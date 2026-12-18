import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { toast } from "sonner"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { appRoutes } from "@/routes/router"
import { server } from "@/test/server"

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const USER: UserDto = {
  id: 1,
  username: "amina",
  email: "amina@example.com",
  fullName: "Amina Kaci",
  role: "MEMBER",
}

function renderJoin(path = "/join") {
  server.use(
    http.get("*/api/auth/me", () =>
      HttpResponse.json(
        { status: 401, title: "Unauthorized", detail: "Not authenticated" },
        { status: 401 },
      ),
    ),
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

async function fillAndSubmit() {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText("Username"), "amina")
  await user.type(screen.getByLabelText("Email address"), "amina@example.com")
  await user.type(screen.getByLabelText("Password"), "password123")
  await user.click(screen.getByRole("button", { name: /create account/i }))
  return user
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("JoinPage", () => {
  it("shows client-side validation errors", async () => {
    const user = userEvent.setup()
    renderJoin()

    await user.type(
      await screen.findByLabelText("Username"),
      "bad name!",
    )
    await user.type(screen.getByLabelText("Email address"), "amina@example.com")
    await user.type(screen.getByLabelText("Password"), "short")
    await user.click(screen.getByRole("button", { name: /create account/i }))

    expect(
      await screen.findByText(
        "Use letters, digits, underscore, dot, or hyphen.",
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Password must be at least 8 characters."),
    ).toBeInTheDocument()
  })

  it("navigates to /login with a toast on success", async () => {
    server.use(
      http.post("*/api/auth/register", () =>
        HttpResponse.json(USER, { status: 201 }),
      ),
    )
    const router = renderJoin()

    await fillAndSubmit()

    expect(
      await screen.findByRole(
        "heading",
        { name: "Welcome back." },
      ),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/login")
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith(
      "Account created. You can log in now.",
    )
  })

  it("shows a 409 username duplicate on the username field", async () => {
    server.use(
      http.post("*/api/auth/register", () =>
        HttpResponse.json(
          { status: 409, title: "Conflict", detail: "Username already exists." },
          { status: 409 },
        ),
      ),
    )
    renderJoin()

    await fillAndSubmit()

    expect(
      await screen.findByText("Username already exists."),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Username")).toHaveAttribute(
      "aria-invalid",
      "true",
    )
    expect(screen.getByLabelText("Email address")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    )
  })

  it("shows a 409 email duplicate on the email field", async () => {
    server.use(
      http.post("*/api/auth/register", () =>
        HttpResponse.json(
          { status: 409, title: "Conflict", detail: "Email already exists." },
          { status: 409 },
        ),
      ),
    )
    renderJoin()

    await fillAndSubmit()

    expect(
      await screen.findByText("Email already exists."),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Email address")).toHaveAttribute(
      "aria-invalid",
      "true",
    )
    expect(screen.getByLabelText("Username")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    )
  })

  it("shows 400 field errors from the errors map", async () => {
    server.use(
      http.post("*/api/auth/register", () =>
        HttpResponse.json(
          {
            status: 400,
            title: "Bad request",
            detail: "Validation failed",
            errors: {
              username: "Username is taken.",
              email: "Email is invalid.",
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderJoin()

    await fillAndSubmit()

    expect(
      await screen.findByText("Username is taken."),
    ).toBeInTheDocument()
    expect(screen.getByText("Email is invalid.")).toBeInTheDocument()
  })

  it("shows a toast on 429", async () => {
    server.use(
      http.post("*/api/auth/register", () =>
        HttpResponse.json(
          {
            status: 429,
            title: "Too Many Requests",
            detail: "Too many attempts. Please try again later.",
          },
          { status: 429 },
        ),
      ),
    )
    renderJoin()

    await fillAndSubmit()

    expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
      "Too many attempts. Please wait a few minutes and try again.",
    )
  })

  it("keeps next on the Log in link", async () => {
    renderJoin("/join?next=%2Fideas%2Fnew")

    const links = await screen.findAllByRole("link", { name: "Log in" })
    expect(
      links.some(
        (link) => link.getAttribute("href") === "/login?next=%2Fideas%2Fnew",
      ),
    ).toBe(true)
  })
})
