import { cleanup, render, screen } from "@testing-library/react"
import { RouterProvider } from "react-router"
import { afterEach, describe, expect, it } from "vitest"
import { createAppRouter } from "@/routes/router"

afterEach(() => {
  cleanup()
})

describe("AppLayout", () => {
  it("renders the header, the routed content and the footer", async () => {
    window.history.pushState({}, "", "/")
    render(<RouterProvider router={createAppRouter()} />)

    expect(await screen.findByRole("banner")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", {
        name: "Proposals from the CSCC community.",
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole("contentinfo")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Explore the feed" }),
    ).toBeInTheDocument()
  })

  it("renders the 404 page inside the layout", async () => {
    window.history.pushState({}, "", "/no-such-page")
    render(<RouterProvider router={createAppRouter()} />)

    expect(
      await screen.findByRole("heading", { name: "404 — Page not found" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("banner")).toBeInTheDocument()
    expect(screen.getByRole("contentinfo")).toBeInTheDocument()
  })
})
