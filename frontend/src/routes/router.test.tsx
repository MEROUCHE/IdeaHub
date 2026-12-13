import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { RouterProvider } from "react-router"
import { afterEach, describe, expect, it } from "vitest"
import { createAppRouter } from "@/routes/router"
import { server } from "@/test/server"

afterEach(() => {
  cleanup()
})

function renderApp() {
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
  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={createAppRouter()} />
    </QueryClientProvider>,
  )
}

describe("router", () => {
  it("renders the feed placeholder at /", async () => {
    window.history.pushState({}, "", "/")
    renderApp()

    expect(
      await screen.findByRole("heading", {
        name: "Proposals from the CSCC community.",
      }),
    ).toBeInTheDocument()
  })

  it("renders the 404 page at an unknown path", async () => {
    window.history.pushState({}, "", "/no-such-page")
    renderApp()

    expect(
      await screen.findByRole("heading", { name: "404 — Page not found" }),
    ).toBeInTheDocument()
  })
})
