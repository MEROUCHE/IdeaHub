import { cleanup, render, screen } from "@testing-library/react"
import { RouterProvider } from "react-router"
import { afterEach, describe, expect, it } from "vitest"
import { createAppRouter } from "@/routes/router"

afterEach(() => {
  cleanup()
})

describe("router", () => {
  it("renders the feed placeholder at /", async () => {
    window.history.pushState({}, "", "/")
    render(<RouterProvider router={createAppRouter()} />)

    expect(
      await screen.findByRole("heading", {
        name: "Proposals from the CSCC community.",
      }),
    ).toBeInTheDocument()
  })

  it("renders the 404 page at an unknown path", async () => {
    window.history.pushState({}, "", "/no-such-page")
    render(<RouterProvider router={createAppRouter()} />)

    expect(
      await screen.findByRole("heading", { name: "404 — Page not found" }),
    ).toBeInTheDocument()
  })
})
