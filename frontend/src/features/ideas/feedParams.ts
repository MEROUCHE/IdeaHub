import { useMemo } from "react"
import { useSearchParams } from "react-router"
import { CATEGORIES, type Category } from "@/lib/categories"

export type FeedSort = "popular" | "recent"

export interface FeedUrlParams {
  q: string
  category: Category | null
  sort: FeedSort
  page: number
}

export interface FeedApiParams {
  search?: string
  category?: Category
  sort: FeedSort
  page: number
  size: number
  authorId?: number
}

export const FEED_PAGE_SIZE = 10

export const DEFAULT_FEED_PARAMS: FeedUrlParams = {
  q: "",
  category: null,
  sort: "popular",
  page: 1,
}

const CATEGORY_SET = new Set<string>(CATEGORIES)

export function parseFeedParams(
  search: string | URLSearchParams,
): FeedUrlParams {
  const params =
    typeof search === "string"
      ? new URLSearchParams(search.startsWith("?") ? search.slice(1) : search)
      : search

  const rawCategory = params.get("category")
  const rawPage = Number.parseInt(params.get("page") ?? "", 10)

  return {
    q: params.get("q")?.trim() ?? "",
    category:
      rawCategory && CATEGORY_SET.has(rawCategory)
        ? (rawCategory as Category)
        : null,
    sort: params.get("sort") === "recent" ? "recent" : "popular",
    page: Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1,
  }
}

export function toApiParams(params: FeedUrlParams): FeedApiParams {
  return {
    search: params.q ? params.q : undefined,
    category: params.category ?? undefined,
    sort: params.sort,
    page: params.page - 1,
    size: FEED_PAGE_SIZE,
  }
}

export function buildFeedSearch(params: FeedUrlParams): string {
  const searchParams = new URLSearchParams()
  if (params.q) {
    searchParams.set("q", params.q)
  }
  if (params.category) {
    searchParams.set("category", params.category)
  }
  if (params.sort !== DEFAULT_FEED_PARAMS.sort) {
    searchParams.set("sort", params.sort)
  }
  if (params.page !== DEFAULT_FEED_PARAMS.page) {
    searchParams.set("page", String(params.page))
  }
  return searchParams.toString()
}

export function withFeedParams(
  current: FeedUrlParams,
  patch: Partial<FeedUrlParams>,
): FeedUrlParams {
  const filterChanged =
    "q" in patch || "category" in patch || "sort" in patch
  return {
    ...current,
    ...patch,
    q: patch.q !== undefined ? patch.q.trim() : current.q,
    page:
      patch.page !== undefined ? patch.page : filterChanged ? 1 : current.page,
  }
}

export function useFeedParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  const params = useMemo(
    () => parseFeedParams(searchParams),
    [searchParams],
  )
  const apiParams = useMemo(() => toApiParams(params), [params])

  const setParams = (patch: Partial<FeedUrlParams>) => {
    const next = withFeedParams(params, patch)
    const query = buildFeedSearch(next)
    setSearchParams(query ? `?${query}` : "", { replace: true })
  }

  const clearFilters = () => {
    setParams({ q: "", category: null, sort: "popular" })
  }

  return { params, apiParams, setParams, clearFilters }
}
