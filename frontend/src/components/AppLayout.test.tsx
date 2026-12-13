import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { afterEach, describe, expect, it } from "vitest"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { appRoutes } from "@/routes/router"
import { server } from "@/test/server"

if (typeof Element.prototype.hasPointerCapture !== "function") {
  Element.prototype.hasPointerCapture = () => false
}
if (typeof Element.prototype.setPointerCapture !== "function") {
  Element.prototype.setPointerCapture = () => {}
}
if (typeof Element.prototype.releasePointerCapture !== "function") {
  Element.prototype.releasePointerCapture = () => {}
}
if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {}
}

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

function renderAppAt(
  path: string,
  user: UserDto | null,
  isSignedOut: () => boolean = () => false,
) {
  server.use(
    http.get("*/api/auth/me", () => {
      if (!user || isSignedOut()) {
        return HttpResponse.json(
          { status: 401, title: "Unauthorized", detail: "Not authenticated" },
          { status: 401 },
        )
      }
      return HttpResponse.json(user)
    }),
    http.post("*/api/auth/logout", () =>
      HttpResponse.json(null, { status: 204 }),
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

afterEach(() => {
  cleanup()
})

describe("AppLayout", () => {
  it("renders the header, the routed content and the footer", async () => {
    renderAppAt("/", null)

    expect(await screen.findByRole("banner")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", {
        name: "Proposals from the CSCC community.",
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole("contentinfo")).toBeInTheDocument()
  })

  it("renders the 404 page inside the layout", async () => {
    renderAppAt("/no-such-page", null)

    expect(
      await screen.findByRole("heading", { name: "404 — Page not found" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("banner")).toBeInTheDocument()
    expect(screen.getByRole("contentinfo")).toBeInTheDocument()
  })

  it("shows Log in and Join to a visitor", async () => {
    renderAppAt("/", null)

    expect(
      await screen.findByRole("link", { name: "Log in" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /join/i })).toBeInTheDocument()
  })

  it("shows the member menu with the display name", async () => {
    renderAppAt("/", MEMBER)

    expect(
      await screen.findByRole("button", { name: /user menu for bouchachi mehdi/i }),
    ).toBeInTheDocument()
    expect(screen.getByText("Bouchachi Mehdi")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "My ideas" })).toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "Admin" }),
    ).not.toBeInTheDocument()
  })

  it("shows the Admin pill to an admin", async () => {
    renderAppAt("/", ADMIN)

    expect(
      await screen.findByRole("link", { name: "Admin" }),
    ).toBeInTheDocument()
  })

  it("signs out, shows the visitor header and navigates to /", async () => {
    const user = userEvent.setup()
    let signedOut = false
    server.use(
      http.post("*/api/auth/logout", () => {
        signedOut = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const router = renderAppAt("/profile", MEMBER, () => signedOut)

    await user.click(
      await screen.findByRole("button", { name: /user menu/i }),
    )
    await user.click(
      await screen.findByRole("menuitem", { name: /sign out/i }),
    )

    expect(
      await screen.findByRole("link", { name: "Log in" }),
    ).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe("/"))
  })
})
