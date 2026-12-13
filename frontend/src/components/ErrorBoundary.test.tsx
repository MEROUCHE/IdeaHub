import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import ErrorBoundary from "@/components/ErrorBoundary"

function Thrower(): never {
  throw new Error("boom")
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe("ErrorBoundary", () => {
  it("renders children when there is no error", () => {
    render(
      <ErrorBoundary>
        <p>All good</p>
      </ErrorBoundary>,
    )

    expect(screen.getByText("All good")).toBeInTheDocument()
  })

  it("shows the friendly fallback without a stack trace on error", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    render(
      <ErrorBoundary>
        <Thrower />
      </ErrorBoundary>,
    )

    expect(
      screen.getByRole("heading", { name: "Something went wrong" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Go home" })).toHaveAttribute(
      "href",
      "/",
    )
    expect(document.body.textContent).not.toContain("boom")
  })
})
