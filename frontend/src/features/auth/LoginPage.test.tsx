import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { delay, http, HttpResponse } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { afterEach, describe, expect, it } from "vitest"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { appRoutes } from "@/routes/router"
import { server } from "@/test/server"

const USER: UserDto = {
  id: 1,
  username: "amina",
  email: "amina@example.com",
  fullName: "Amina Kaci",
  role: "MEMBER",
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

function renderLogin(path = "/login", meUser: UserDto | null = null) {
  server.use(meHandler(meUser))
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

async function fillAndSubmit(identifier: string, password: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText("Username or email"), identifier)
  await user.type(screen.getByLabelText("Password"), password)
  await user.click(screen.getByRole("button", { name: /log in/i }))
  return user
}

afterEach(() => {
  cleanup()
})

describe("LoginPage", () => {
  it("shows validation messages for empty fields", async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.click(
      await screen.findByRole("button", { name: /log in/i }),
    )

    expect(
      await screen.findByText("Enter your username or email."),
    ).toBeInTheDocument()
    expect(screen.getByText("Enter your password.")).toBeInTheDocument()
  })

  it("redirects to / on success", async () => {
    server.use(http.post("*/api/auth/login", () => HttpResponse.json(USER)))
    const router = renderLogin()

    await screen.findByLabelText("Username or email")
    await fillAndSubmit("amina", "password123")

    expect(
      await screen.findByRole(
        "heading",
        { name: "Community ideas" },
      ),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/")
  })

  it("redirects to a safe next value on success", async () => {
    server.use(http.post("*/api/auth/login", () => HttpResponse.json(USER)))
    const router = renderLogin("/login?next=%2Fprofile")

    await screen.findByLabelText("Username or email")
    await fillAndSubmit("amina", "password123")

    expect(
      await screen.findByRole("heading", { name: "My profile" }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/profile")
  })

  it("redirects an unsafe next value to /", async () => {
    server.use(http.post("*/api/auth/login", () => HttpResponse.json(USER)))
    const router = renderLogin("/login?next=%2F%2Fevil.com")

    await screen.findByLabelText("Username or email")
    await fillAndSubmit("amina", "password123")

    expect(
      await screen.findByRole(
        "heading",
        { name: "Community ideas" },
      ),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/")
  })

  it("shows the form-level message and clears the password on 401", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json(
          { status: 401, title: "Unauthorized", detail: "Invalid credentials" },
          { status: 401 },
        ),
      ),
    )
    renderLogin()

    await screen.findByLabelText("Username or email")
    await fillAndSubmit("amina", "wrong-password")

    expect(
      await screen.findByText("Incorrect username, email or password."),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Password")).toHaveValue("")
    expect(screen.getByLabelText("Username or email")).toHaveValue("amina")
  })

  it("shows the form-level message on 429", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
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
    renderLogin()

    await screen.findByLabelText("Username or email")
    await fillAndSubmit("amina", "password123")

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(
      "Too many attempts. Please wait a few minutes and try again.",
    )
  })

  it("disables the button while pending", async () => {
    server.use(
      http.post("*/api/auth/login", async () => {
        await delay(150)
        return HttpResponse.json(USER)
      }),
    )
    renderLogin()

    const user = userEvent.setup()
    await user.type(
      await screen.findByLabelText("Username or email"),
      "amina",
    )
    await user.type(screen.getByLabelText("Password"), "password123")
    await user.click(screen.getByRole("button", { name: /log in/i }))

    await waitFor(() =>
      expect(screen.getByRole("button", { name: /log in/i })).toBeDisabled(),
    )
  })

  it("keeps next on the Create an account link", async () => {
    renderLogin("/login?next=%2Fprofile")

    expect(
      await screen.findByRole("link", { name: "Create an account" }),
    ).toHaveAttribute("href", "/join?next=%2Fprofile")
  })

  it("redirects a signed-in user away from /login", async () => {
    const router = renderLogin("/login", USER)

    expect(
      await screen.findByRole(
        "heading",
        { name: "Community ideas" },
      ),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/")
  })
})
