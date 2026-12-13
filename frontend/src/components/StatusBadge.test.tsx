import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import StatusBadge from "@/components/StatusBadge"
import type { IdeaStatus } from "@/lib/status"

afterEach(() => {
  cleanup()
})

const CASES: ReadonlyArray<readonly [IdeaStatus, string]> = [
  ["PENDING", "Pending"],
  ["APPROVED", "Approved"],
  ["REJECTED", "Rejected"],
  ["ARCHIVED", "Archived"],
]

describe("StatusBadge", () => {
  it.each(CASES)("renders %s as %s", (status, label) => {
    render(<StatusBadge status={status} />)

    expect(screen.getByText(label)).toBeInTheDocument()
  })
})
