import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import EmptyState from "@/components/EmptyState"
import { Button } from "@/components/ui/button"

afterEach(() => {
  cleanup()
})

describe("EmptyState", () => {
  it("renders title, description and action", () => {
    render(
      <EmptyState
        title="No ideas yet"
        description="Be the first to propose something."
        action={<Button type="button">Propose an idea</Button>}
      />,
    )

    expect(
      screen.getByRole("heading", { name: "No ideas yet" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Be the first to propose something."),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Propose an idea" }),
    ).toBeInTheDocument()
  })
})
