import { describe, expect, it } from "vitest"
import {
  buildFeedSearch,
  DEFAULT_FEED_PARAMS,
  parseFeedParams,
  toApiParams,
  withFeedParams,
} from "@/features/ideas/feedParams"

describe("parseFeedParams", () => {
  it("returns defaults for an empty query string", () => {
    expect(parseFeedParams("")).toEqual(DEFAULT_FEED_PARAMS)
    expect(parseFeedParams("?")).toEqual(DEFAULT_FEED_PARAMS)
  })

  it("falls back to defaults for invalid values", () => {
    expect(
      parseFeedParams("?category=BOGUS&sort=bogus&page=abc"),
    ).toEqual(DEFAULT_FEED_PARAMS)
  })

  it("trims the search text", () => {
    expect(parseFeedParams("?q=%20lofi%20").q).toBe("lofi")
  })

  it("clamps page 0 and negative pages to 1", () => {
    expect(parseFeedParams("?page=0").page).toBe(1)
    expect(parseFeedParams("?page=-2").page).toBe(1)
  })
})

describe("toApiParams", () => {
  it("converts the 1-based URL page to a 0-based API page", () => {
    expect(
      toApiParams({
        q: "lofi",
        category: "EVENT",
        sort: "recent",
        page: 3,
      }),
    ).toEqual({
      search: "lofi",
      category: "EVENT",
      sort: "recent",
      page: 2,
      size: 10,
    })
  })

  it("omits empty search and category", () => {
    expect(toApiParams(DEFAULT_FEED_PARAMS)).toEqual({
      search: undefined,
      category: undefined,
      sort: "popular",
      page: 0,
      size: 10,
    })
  })
})

describe("buildFeedSearch", () => {
  it("omits default values from the URL", () => {
    expect(buildFeedSearch(DEFAULT_FEED_PARAMS)).toBe("")
    expect(buildFeedSearch({ ...DEFAULT_FEED_PARAMS, page: 2 })).toBe(
      "page=2",
    )
  })

  it("includes non-default values", () => {
    expect(
      buildFeedSearch({
        q: "lofi",
        category: "EVENT",
        sort: "recent",
        page: 2,
      }),
    ).toBe("q=lofi&category=EVENT&sort=recent&page=2")
  })
})

describe("withFeedParams", () => {
  const base = { q: "lofi", category: "EVENT" as const, sort: "recent" as const, page: 3 }

  it("resets page to 1 when q changes", () => {
    expect(withFeedParams(base, { q: "cafe" }).page).toBe(1)
  })

  it("resets page to 1 when category changes", () => {
    expect(withFeedParams(base, { category: "PROJECT" }).page).toBe(1)
  })

  it("resets page to 1 when sort changes", () => {
    expect(withFeedParams(base, { sort: "popular" }).page).toBe(1)
  })

  it("keeps filters when only the page changes", () => {
    const next = withFeedParams(base, { page: 2 })

    expect(next).toEqual({ ...base, page: 2 })
  })
})
