import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import VoteButton from "@/components/VoteButton"

afterEach(() => {
  cleanup()
})

describe("VoteButton", () => {
  it("calls onToggle with false when not voted", async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    render(<VoteButton count={6} hasVoted={false} onToggle={onToggle} />)

    const button = screen.getByRole("button", { name: "Vote, 6 votes" })
    expect(button).toHaveAttribute("aria-pressed", "false")

    await user.click(button)

    expect(onToggle).toHaveBeenCalledTimes(1)
    expect(onToggle).toHaveBeenCalledWith(false)
  })

  it("calls onToggle with true when voted", async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    render(<VoteButton count={6} hasVoted onToggle={onToggle} />)

    const button = screen.getByRole("button", {
      name: "Remove your vote, 6 votes",
    })
    expect(button).toHaveAttribute("aria-pressed", "true")

    await user.click(button)

    expect(onToggle).toHaveBeenCalledTimes(1)
    expect(onToggle).toHaveBeenCalledWith(true)
  })

  it("does nothing when disabled and shows the reason as title", async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    render(
      <VoteButton
        count={6}
        hasVoted={false}
        disabled
        disabledReason="Log in to vote"
        onToggle={onToggle}
      />,
    )

    const button = screen.getByRole("button", { name: "Vote, 6 votes" })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute("title", "Log in to vote")

    await user.click(button)

    expect(onToggle).not.toHaveBeenCalled()
  })

  it("remounts the count span with the pop class when the count changes", () => {
    const { rerender } = render(
      <VoteButton count={6} hasVoted={false} onToggle={vi.fn()} />,
    )
    const before = screen.getByText("6")

    rerender(<VoteButton count={7} hasVoted onToggle={vi.fn()} />)

    const after = screen.getByText("7")
    expect(after).not.toBe(before)
    expect(after.className).toContain("motion-pop")
  })

  it("is disabled while pending", () => {
    render(<VoteButton count={6} hasVoted={false} pending onToggle={vi.fn()} />)

    expect(screen.getByRole("button", { name: "Vote, 6 votes" })).toBeDisabled()
  })
})
