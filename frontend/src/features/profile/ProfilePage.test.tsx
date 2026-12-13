import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { toast } from "sonner"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { UserDto } from "@/features/auth/useCurrentUser"
import type { ProfileDto } from "@/features/profile/useProfile"
import { appRoutes } from "@/routes/router"
import { server } from "@/test/server"

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const MEMBER_USER: UserDto = {
  id: 42,
  username: "mehdi",
  email: "mehdi@example.com",
  role: "MEMBER",
}

const ADMIN_USER: UserDto = {
  id: 2,
  username: "ideahub-owner",
  email: "owner@example.com",
  role: "ADMIN",
}

function makeProfile(overrides: Partial<ProfileDto> = {}): ProfileDto {
  return {
    id: 42,
    username: "mehdi",
    email: "mehdi@example.com",
    fullName: "",
    bio: "Software engineer",
    avatarUrl: "",
    role: "MEMBER",
    createdAt: "2026-01-01T12:00:00.000Z",
    ...overrides,
  }
}

function meHandler(user: UserDto | null) {
  return http.get("*/api/auth/me", () =>
    user
      ? HttpResponse.json(user)
      : HttpResponse.json(
          { status: 401, title: "Unauthorized", detail: "Not authenticated" },
          { status: 401 },
        ),
  )
}

function renderProfile(
  user: UserDto | null,
  profile: ProfileDto,
  path = "/profile",
) {
  server.use(
    meHandler(user),
    http.get("*/api/profile", () => HttpResponse.json(profile)),
  )
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [path],
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

function problem(status: number, detail: string, errors?: Record<string, string>) {
  return HttpResponse.json(
    { status, title: "Error", detail, errors },
    { status },
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("ProfilePage", () => {
  it("shows the loaded values, read-only email and username heading fallback", async () => {
    renderProfile(MEMBER_USER, makeProfile())

    expect(await screen.findByLabelText("Username")).toHaveValue("mehdi")
    expect(screen.getByLabelText("Biography")).toHaveValue("Software engineer")
    const email = screen.getByLabelText("Email address")
    expect(email).toHaveValue("mehdi@example.com")
    expect(email).toHaveAttribute("readonly")
    expect(email).toHaveAttribute("aria-readonly", "true")
    expect(
      screen.getByRole("heading", { name: "mehdi" }),
    ).toBeInTheDocument()
    expect(screen.getByText("@mehdi · Member")).toBeInTheDocument()
  })

  it("shows Owner for an admin", async () => {
    renderProfile(
      ADMIN_USER,
      makeProfile({
        id: 2,
        username: "ideahub-owner",
        email: "owner@example.com",
        fullName: "IdeaHub Owner",
        role: "ADMIN",
      }),
    )

    expect(
      await screen.findByText("@ideahub-owner · Owner"),
    ).toBeInTheDocument()
  })

  it("keeps Save disabled until a field changes, Reset restores values", async () => {
    const user = userEvent.setup()
    renderProfile(MEMBER_USER, makeProfile())

    const save = await screen.findByRole("button", { name: /save changes/i })
    expect(save).toBeDisabled()
    expect(
      screen.queryByRole("button", { name: "Reset" }),
    ).not.toBeInTheDocument()

    const fullName = screen.getByLabelText("Full name")
    await user.type(fullName, "Bouchachi Mehdi")
    expect(save).toBeEnabled()
    expect(screen.getByRole("button", { name: "Reset" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Reset" }))
    expect(fullName).toHaveValue("")
    expect(save).toBeDisabled()
  })

  it("saves trimmed values with nulls, toasts and updates the header", async () => {
    const bodies: unknown[] = []
    server.use(
      http.put("*/api/profile", async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(
          makeProfile({
            username: "amina2",
            fullName: "Amina Kaci",
            bio: undefined,
            avatarUrl: undefined,
          }),
        )
      }),
    )
    const user = userEvent.setup()
    renderProfile(MEMBER_USER, makeProfile())

    await screen.findByLabelText("Username")
    await user.clear(screen.getByLabelText("Username"))
    await user.type(screen.getByLabelText("Username"), "amina2")
    await user.type(screen.getByLabelText("Full name"), "Amina Kaci")
    await user.clear(screen.getByLabelText("Biography"))
    await user.click(screen.getByRole("button", { name: /save changes/i }))

    await waitFor(() =>
      expect(bodies[0]).toEqual({
        username: "amina2",
        fullName: "Amina Kaci",
        bio: null,
        avatarUrl: null,
      }),
    )
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Profile saved.")
    expect(
      await screen.findByRole("button", {
        name: /user menu for amina kaci/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Amina Kaci" }),
    ).toBeInTheDocument()
  })

  it("shows the taken error on the username field on a 409", async () => {
    server.use(
      http.put("*/api/profile", () =>
        problem(409, "Username already exists."),
      ),
    )
    const user = userEvent.setup()
    renderProfile(MEMBER_USER, makeProfile())

    await screen.findByLabelText("Username")
    const username = screen.getByLabelText("Username")
    await user.clear(username)
    await user.type(username, "taken")
    await user.click(screen.getByRole("button", { name: /save changes/i }))

    expect(
      await screen.findByText("That username is already taken."),
    ).toBeInTheDocument()
    expect(username).toHaveAttribute("aria-invalid", "true")
  })

  it("shows 400 field errors from the errors map", async () => {
    server.use(
      http.put("*/api/profile", () =>
        problem(400, "Validation failed", { bio: "Bio is too long." }),
      ),
    )
    const user = userEvent.setup()
    renderProfile(MEMBER_USER, makeProfile())

    await screen.findByLabelText("Biography")
    await user.type(screen.getByLabelText("Full name"), "X")
    await user.click(screen.getByRole("button", { name: /save changes/i }))

    expect(await screen.findByText("Bio is too long.")).toBeInTheDocument()
  })

  it("shows the generic toast on a 500 and keeps the typed values", async () => {
    server.use(http.put("*/api/profile", () => problem(500, "Boom")))
    const user = userEvent.setup()
    renderProfile(MEMBER_USER, makeProfile())

    await screen.findByLabelText("Full name")
    const fullName = screen.getByLabelText("Full name")
    await user.type(fullName, "New Name")
    await user.click(screen.getByRole("button", { name: /save changes/i }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Could not save your profile. Please try again.",
      ),
    )
    expect(fullName).toHaveValue("New Name")
  })

  it("redirects a visitor to login", async () => {
    const router = renderProfile(null, makeProfile())

    expect(
      await screen.findByRole("heading", { name: "Welcome back." }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    )
    expect(router.state.location.search).toBe("?next=%2Fprofile")
  })
})
