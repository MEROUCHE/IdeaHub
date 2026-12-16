import { act, renderHook } from "@testing-library/react"
import type { ReactNode } from "react"
import { MemoryRouter, useLocation } from "react-router"
import { describe, expect, it } from "vitest"
import {
  buildSearchParams,
  parseEnumParam,
  parsePageParam,
  parseStringParam,
  toSearchParams,
  useUrlParams,
} from "@/lib/searchParams"

describe("search param helpers", () => {
  it("normalizes string and URLSearchParams input", () => {
    expect(toSearchParams("?q=cafe").get("q")).toBe("cafe")
    expect(toSearchParams("q=cafe").get("q")).toBe("cafe")
    expect(toSearchParams(new URLSearchParams("q=cafe")).get("q")).toBe("cafe")
  })

  it("parses pages with a 1-based clamp", () => {
    expect(parsePageParam(new URLSearchParams(""))).toBe(1)
    expect(parsePageParam(new URLSearchParams("page=abc"))).toBe(1)
    expect(parsePageParam(new URLSearchParams("page=0"))).toBe(1)
    expect(parsePageParam(new URLSearchParams("page=-2"))).toBe(1)
    expect(parsePageParam(new URLSearchParams("page=3"))).toBe(3)
  })

  it("trims string params and falls back to empty", () => {
    expect(parseStringParam(new URLSearchParams("q=%20lofi%20"), "q")).toBe(
      "lofi",
    )
    expect(parseStringParam(new URLSearchParams(""), "q")).toBe("")
  })

  it("parses allowed enum values without casts", () => {
    const allowed = ["popular", "recent"] as const
    expect(
      parseEnumParam(new URLSearchParams("sort=recent"), "sort", allowed, null),
    ).toBe("recent")
    expect(
      parseEnumParam(new URLSearchParams("sort=bogus"), "sort", allowed, null),
    ).toBeNull()
    expect(
      parseEnumParam(
        new URLSearchParams(""),
        "sort",
        allowed,
        "popular",
      ),
    ).toBe("popular")
  })

  it("builds a query string and skips empty values", () => {
    expect(
      buildSearchParams([
        ["q", "lofi"],
        ["category", undefined],
        ["page", "2"],
      ]),
    ).toBe("q=lofi&page=2")
    expect(
      buildSearchParams([
        ["q", undefined],
        ["page", undefined],
      ]),
    ).toBe("")
  })
})

interface Params {
  q: string
  page: number
}

function parse(search: URLSearchParams): Params {
  return {
    q: parseStringParam(search, "q"),
    page: parsePageParam(search),
  }
}

function build(params: Params): string {
  return buildSearchParams([
    ["q", params.q || undefined],
    ["page", params.page > 1 ? String(params.page) : undefined],
  ])
}

function patch(current: Params, update: Partial<Params>): Params {
  return {
    ...current,
    ...update,
    page: update.page ?? ("q" in update ? 1 : current.page),
  }
}

function wrapper({ children }: { children: ReactNode }) {
  return <MemoryRouter initialEntries={["/?q=cafe&page=2"]}>{children}</MemoryRouter>
}

describe("useUrlParams", () => {
  it("parses the URL, derives API params and writes defaults away", () => {
    const { result } = renderHook(
      () => ({
        ...useUrlParams({
          parse,
          toApi: (params: Params) => ({
            search: params.q || undefined,
            page: params.page - 1,
          }),
          build,
          patch,
        }),
        location: useLocation(),
      }),
      { wrapper },
    )

    expect(result.current.params).toEqual({ q: "cafe", page: 2 })
    expect(result.current.apiParams).toEqual({ search: "cafe", page: 1 })

    act(() => {
      result.current.setParams({ q: "" })
    })
    expect(result.current.location.search).toBe("")

    act(() => {
      result.current.setParams({ q: "lofi", page: 3 })
    })
    expect(result.current.location.search).toBe("?q=lofi&page=3")
  })
})
