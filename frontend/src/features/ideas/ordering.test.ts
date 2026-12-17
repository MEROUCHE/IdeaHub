import { describe, expect, it } from "vitest"
import type { IdeaSummary } from "@/components/IdeaCard"
import { sortIdeasPopular } from "@/features/ideas/ordering"

function idea(overrides: Partial<IdeaSummary>): IdeaSummary {
  return {
    id: 1,
    title: "Idea",
    voteCount: 0,
    isFeatured: false,
    publishedAt: "2026-12-01T12:00:00.000Z",
    ...overrides,
  }
}

describe("sortIdeasPopular", () => {
  it("puts featured ideas first even with fewer votes", () => {
    const items = [
      idea({ id: 1, voteCount: 100 }),
      idea({ id: 2, voteCount: 1, isFeatured: true }),
    ]

    expect(sortIdeasPopular(items).map((item) => item.id)).toEqual([2, 1])
  })

  it("orders by voteCount descending", () => {
    const items = [
      idea({ id: 1, voteCount: 3 }),
      idea({ id: 2, voteCount: 9 }),
      idea({ id: 3, voteCount: 5 }),
    ]

    expect(sortIdeasPopular(items).map((item) => item.id)).toEqual([2, 3, 1])
  })

  it("breaks vote ties by publishedAt descending, then id descending", () => {
    const items = [
      idea({ id: 1, voteCount: 5, publishedAt: "2026-12-01T12:00:00.000Z" }),
      idea({ id: 2, voteCount: 5, publishedAt: "2026-12-03T12:00:00.000Z" }),
      idea({ id: 3, voteCount: 5, publishedAt: "2026-12-03T12:00:00.000Z" }),
    ]

    expect(sortIdeasPopular(items).map((item) => item.id)).toEqual([3, 2, 1])
  })

  it("does not mutate the input", () => {
    const items = [
      idea({ id: 1, voteCount: 1 }),
      idea({ id: 2, voteCount: 9 }),
    ]
    const copy = [...items]

    const sorted = sortIdeasPopular(items)

    expect(items).toEqual(copy)
    expect(sorted).not.toBe(items)
    expect(sorted.map((item) => item.id)).toEqual([2, 1])
  })

  it("is stable for items that compare equal", () => {
    const items = [
      idea({ id: 1, title: "First", voteCount: 5 }),
      idea({ id: 1, title: "Second", voteCount: 5 }),
      idea({ id: 1, title: "Third", voteCount: 5 }),
    ]

    expect(sortIdeasPopular(items).map((item) => item.title)).toEqual([
      "First",
      "Second",
      "Third",
    ])
  })
})
