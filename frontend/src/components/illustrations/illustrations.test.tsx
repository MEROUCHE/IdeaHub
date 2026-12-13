import { cleanup, render } from "@testing-library/react"
import type { ComponentType } from "react"
import { afterEach, describe, expect, it } from "vitest"
import {
  AdminPanelIllustration,
  BoxesIllustration,
  DoorIllustration,
  IdCardIllustration,
  PencilPaperIllustration,
  PlusCardIllustration,
} from "@/components/illustrations"

const ILLUSTRATIONS: ReadonlyArray<
  readonly [string, ComponentType<{ className?: string }>]
> = [
  ["DoorIllustration", DoorIllustration],
  ["PlusCardIllustration", PlusCardIllustration],
  ["PencilPaperIllustration", PencilPaperIllustration],
  ["IdCardIllustration", IdCardIllustration],
  ["AdminPanelIllustration", AdminPanelIllustration],
  ["BoxesIllustration", BoxesIllustration],
]

afterEach(() => {
  cleanup()
})

describe("illustrations", () => {
  it.each(ILLUSTRATIONS)("%s renders a decorative svg", (name, Illustration) => {
    const { container } = render(<Illustration />)
    const svg = container.querySelector("svg")

    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute("aria-hidden", "true")
    expect(name.length).toBeGreaterThan(0)
  })
})
