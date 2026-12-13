import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import ConfirmDialog from "@/components/ConfirmDialog"
import { Textarea } from "@/components/ui/textarea"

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

afterEach(() => {
  cleanup()
})

describe("ConfirmDialog", () => {
  it("renders children and calls onConfirm", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Reject this idea?"
        description="The author will see the reason."
        confirmLabel="Reject idea"
        onConfirm={onConfirm}
      >
        <Textarea aria-label="Reason" placeholder="Reason" />
      </ConfirmDialog>,
    )

    expect(screen.getByLabelText("Reason")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Reject idea" }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it("disables both buttons while pending", () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Publishing"
        description="Please wait."
        confirmLabel="Publish"
        pending
        onConfirm={vi.fn()}
      />,
    )

    expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
  })

  it("applies the danger tone to the confirm button", () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Withdraw idea?"
        description="This cannot be undone."
        confirmLabel="Withdraw"
        tone="danger"
        onConfirm={vi.fn()}
      />,
    )

    expect(screen.getByRole("button", { name: "Withdraw" })).toHaveClass(
      "bg-red-600",
    )
  })
})
