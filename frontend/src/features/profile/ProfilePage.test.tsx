import { File as NodeFile } from "node:buffer"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { delay, http, HttpResponse } from "msw"
import { FormData as UndiciFormData } from "undici"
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

globalThis.FormData = UndiciFormData as unknown as typeof FormData

function chooseFile(input: HTMLElement, file: NodeFile) {
  fireEvent.change(input, {
    target: { files: [file as unknown as File] },
  })
}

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
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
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

  it("shows the saved bio on the public profile right after editing", async () => {
    let savedBio = "Old bio"
    server.use(
      http.get("*/api/users/42", () =>
        HttpResponse.json({
          id: 42,
          username: "mehdi",
          fullName: "",
          bio: savedBio,
          avatarUrl: null,
          role: "MEMBER",
          memberSince: "2026-01-01T12:00:00.000Z",
          publishedIdeas: 0,
          votesReceived: 0,
        }),
      ),
      http.get("*/api/ideas", () =>
        HttpResponse.json({
          content: [],
          page: 0,
          size: 10,
          totalElements: 0,
          totalPages: 0,
        }),
      ),
      http.put("*/api/profile", async ({ request }) => {
        const body = (await request.json()) as { bio: string | null }
        savedBio = body.bio ?? ""
        return HttpResponse.json(makeProfile({ bio: body.bio ?? undefined }))
      }),
    )
    const user = userEvent.setup()
    const router = renderProfile(
      MEMBER_USER,
      makeProfile({ bio: "Old bio" }),
      "/members/42",
    )

    expect(await screen.findByText("Old bio")).toBeInTheDocument()

    await router.navigate("/profile")
    const bio = await screen.findByLabelText("Biography")
    await user.clear(bio)
    await user.type(bio, "Building a repair cafe")
    await user.click(screen.getByRole("button", { name: /save changes/i }))
    await waitFor(() =>
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Profile saved."),
    )

    await router.navigate("/members/42")
    expect(
      await screen.findByText("Building a repair cafe"),
    ).toBeInTheDocument()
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

  it("shows a View public profile link to the own public page", async () => {
    renderProfile(MEMBER_USER, makeProfile())

    const link = await screen.findByRole("link", {
      name: "View public profile",
    })
    expect(link).toHaveAttribute("href", "/members/42")
  })

  it("rejects a non-JPEG/PNG file without sending a request", async () => {
    let uploads = 0
    server.use(
      http.post("*/api/profile/avatar", () => {
        uploads += 1
        return HttpResponse.json(makeProfile())
      }),
    )
    renderProfile(MEMBER_USER, makeProfile())

    await screen.findByLabelText("Profile photo file")
    const file = new NodeFile(["hello"], "notes.txt", { type: "text/plain" })
    chooseFile(screen.getByLabelText("Profile photo file"), file)

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Please choose a JPEG or PNG image.",
      ),
    )
    expect(uploads).toBe(0)
    expect(screen.queryByText("Avatar URL")).toBeNull()
  })

  it("rejects an image over 2 MB without sending a request", async () => {
    let uploads = 0
    server.use(
      http.post("*/api/profile/avatar", () => {
        uploads += 1
        return HttpResponse.json(makeProfile())
      }),
    )
    renderProfile(MEMBER_USER, makeProfile())

    await screen.findByLabelText("Profile photo file")
    const file = new NodeFile(["x".repeat(2 * 1024 * 1024 + 1)], "big.png", {
      type: "image/png",
    })
    chooseFile(screen.getByLabelText("Profile photo file"), file)

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "The image is too large. The maximum size is 2 MB.",
      ),
    )
    expect(uploads).toBe(0)
  })

  it("uploads a valid photo, toasts and updates the header avatar", async () => {
    let uploads = 0
    server.use(
      http.post("*/api/profile/avatar", async () => {
        uploads += 1
        await delay(80)
        return HttpResponse.json(
          makeProfile({ avatarUrl: "/api/users/42/avatar?v=1" }),
        )
      }),
    )
    renderProfile(MEMBER_USER, makeProfile())

    const input = await screen.findByLabelText("Profile photo file")
    const uploadButton = screen.getByRole("button", { name: "Upload photo" })
    const file = new NodeFile(["img"], "avatar.png", { type: "image/png" })
    chooseFile(input, file)

    expect(await screen.findByText("Updating photo")).toBeInTheDocument()
    expect(uploadButton).toBeDisabled()

    await waitFor(() =>
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Photo updated."),
    )
    expect(uploads).toBe(1)
    const menu = await screen.findByRole("button", {
      name: /user menu for mehdi/i,
    })
    expect(menu.querySelector('img[src="/api/users/42/avatar?v=1"]')).not.toBeNull()

    chooseFile(input, file)
    await waitFor(() => expect(uploads).toBe(2))
  })

  it.each([
    [400, "The image could not be read.", "The image could not be read."],
    [
      413,
      "Too large",
      "The image is too large. The maximum size is 2 MB.",
    ],
    [500, "Boom", "Could not update your photo. Please try again."],
  ])("shows the right toast for an upload failing with %s", async (status, detail, expected) => {
    server.use(
      http.post("*/api/profile/avatar", () => problem(status, detail)),
    )
    renderProfile(MEMBER_USER, makeProfile())

    await screen.findByLabelText("Profile photo file")
    const file = new NodeFile(["img"], "avatar.png", { type: "image/png" })
    chooseFile(screen.getByLabelText("Profile photo file"), file)

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(expected),
    )
  })

  it("removes the photo only after confirmation and Cancel keeps it", async () => {
    let deletes = 0
    server.use(
      http.delete("*/api/profile/avatar", () => {
        deletes += 1
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderProfile(
      MEMBER_USER,
      makeProfile({ avatarUrl: "/api/users/42/avatar?v=1" }),
    )

    const remove = await screen.findByRole("button", { name: "Remove photo" })
    await user.click(remove)
    expect(
      await screen.findByRole("heading", { name: "Remove your photo?" }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Remove your photo?" }),
      ).toBeNull(),
    )
    expect(deletes).toBe(0)

    await user.click(remove)
    await screen.findByRole("heading", { name: "Remove your photo?" })
    const confirmButtons = screen.getAllByRole("button", {
      name: "Remove photo",
    })
    await user.click(confirmButtons[confirmButtons.length - 1])

    await waitFor(() =>
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Photo removed."),
    )
    expect(deletes).toBe(1)
    expect(
      screen.queryByRole("button", { name: "Remove photo" }),
    ).not.toBeInTheDocument()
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
