import { describe, expect, it } from "vitest"
import {
  buildMyIdeasSearch,
  DEFAULT_MY_IDEAS_PARAMS,
  parseMyIdeasParams,
  toMyIdeasApiParams,
  withMyIdeasParams,
} from "@/features/my-ideas/myIdeasParams"

describe("parseMyIdeasParams", () => {
  it("returns defaults for an empty query string", () => {
    expect(parseMyIdeasParams("")).toEqual(DEFAULT_MY_IDEAS_PARAMS)
  })

  it("falls back to All for an invalid status", () => {
    expect(parseMyIdeasParams("?status=BOGUS").status).toBeNull()
  })

  it("parses a valid status and page", () => {
    expect(parseMyIdeasParams("?status=PENDING&page=3")).toEqual({
      status: "PENDING",
      page: 3,
    })
  })
})

describe("toMyIdeasApiParams", () => {
  it("converts the 1-based page to 0-based and omits status for All", () => {
    expect(toMyIdeasApiParams({ status: null, page: 1 })).toEqual({
      status: undefined,
      page: 0,
      size: 10,
    })
    expect(toMyIdeasApiParams({ status: "APPROVED", page: 2 })).toEqual({
      status: "APPROVED",
      page: 1,
      size: 10,
    })
  })
})

describe("buildMyIdeasSearch", () => {
  it("omits defaults from the URL", () => {
    expect(buildMyIdeasSearch(DEFAULT_MY_IDEAS_PARAMS)).toBe("")
    expect(buildMyIdeasSearch({ status: "PENDING", page: 2 })).toBe(
      "status=PENDING&page=2",
    )
  })
})

describe("withMyIdeasParams", () => {
  it("resets page to 1 when status changes", () => {
    expect(
      withMyIdeasParams({ status: null, page: 3 }, { status: "PENDING" }).page,
    ).toBe(1)
  })

  it("keeps status when only the page changes", () => {
    expect(
      withMyIdeasParams({ status: "PENDING", page: 1 }, { page: 2 }),
    ).toEqual({ status: "PENDING", page: 2 })
  })
})
