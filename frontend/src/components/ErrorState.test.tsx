import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import ErrorState from "@/components/ErrorState"

afterEach(() => {
  cleanup()
})

describe("ErrorState", () => {
  it("renders the message and calls onRetry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<ErrorState message="We could not load the ideas." onRetry={onRetry} />)

    expect(screen.getByText("We could not load the ideas.")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Try again" }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders a default message without a retry button", () => {
    render(<ErrorState />)

    expect(
      screen.getByText("Something went wrong. Please try again."),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument()
  })
})
