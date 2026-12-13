import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import {
  ListSkeleton,
  TableRowsSkeleton,
} from "@/components/skeletons"

afterEach(() => {
  cleanup()
})

describe("skeletons", () => {
  it("renders the requested number of idea card skeletons", () => {
    const { container } = render(<ListSkeleton count={3} />)

    expect(container.querySelectorAll("article")).toHaveLength(3)
  })

  it("renders the requested table rows and columns", () => {
    const { container } = render(<TableRowsSkeleton rows={2} columns={4} />)

    expect(container.querySelectorAll("[data-skeleton-cell]")).toHaveLength(8)
  })

  it("has no accessible text", () => {
    const { container } = render(<ListSkeleton count={1} />)

    expect(container.textContent?.trim()).toBe("")
    expect(screen.queryByRole("heading")).not.toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })
})
