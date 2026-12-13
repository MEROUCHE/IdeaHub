import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { delay, http, HttpResponse } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { afterEach, describe, expect, it } from "vitest"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { appRoutes } from "@/routes/router"
import { server } from "@/test/server"

const MEMBER: UserDto = {
  id: 1,
  username: "mehdi",
  email: "mehdi@example.com",
  fullName: "Bouchachi Mehdi",
  role: "MEMBER",
}

const ADMIN: UserDto = {
  id: 2,
  username: "ideahub-owner",
  email: "owner@example.com",
  role: "ADMIN",
}

function meHandler(user: UserDto | null, pending = false) {
  return http.get("*/api/auth/me", async () => {
    if (pending) {
      await delay(100)
    }
    if (!user) {
      return HttpResponse.json(
        { status: 401, title: "Unauthorized", detail: "Not authenticated" },
        { status: 401 },
      )
    }
    return HttpResponse.json(user)
  })
}

function renderAt(path: string) {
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

afterEach(() => {
  cleanup()
})

describe("route guards", () => {
  it("redirects a visitor from /profile to login with next", async () => {
    server.use(meHandler(null))
    const router = renderAt("/profile")

    expect(
      await screen.findByRole(
        "heading",
        { name: "Welcome back." },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    )
    expect(router.state.location.search).toBe("?next=%2Fprofile")
  })

  it("shows the 404 page to a member opening /admin", async () => {
    server.use(meHandler(MEMBER))
    const router = renderAt("/admin")

    expect(
      await screen.findByRole("heading", { name: "404 — Page not found" }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/admin")
  })

  it("shows the admin placeholder to an admin opening /admin", async () => {
    server.use(meHandler(ADMIN))
    renderAt("/admin")

    expect(
      await screen.findByRole("heading", { name: "Admin dashboard" }),
    ).toBeInTheDocument()
  })

  it("redirects a signed-in user from /login to /", async () => {
    server.use(meHandler(MEMBER))
    const router = renderAt("/login")

    expect(
      await screen.findByRole(
        "heading",
        { name: "Community ideas" },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/")
  })

  it("redirects a signed-in user from /login to the safe next value", async () => {
    server.use(meHandler(MEMBER))
    const router = renderAt("/login?next=%2Fmy-ideas")

    expect(
      await screen.findByRole("heading", { name: "My ideas" }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/my-ideas")
  })

  it("does not redirect while /auth/me is pending", async () => {
    server.use(meHandler(null, true))
    const router = renderAt("/profile")

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/profile")

    expect(
      await screen.findByRole("heading", { name: "Welcome back." }),
    ).toBeInTheDocument()
  })
})
