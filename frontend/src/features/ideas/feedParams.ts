import { CATEGORIES, type Category } from "@/lib/categories"
import {
  buildSearchParams,
  DEFAULT_PAGE_SIZE,
  parseEnumParam,
  parsePageParam,
  parseStringParam,
  toSearchParams,
  useUrlParams,
} from "@/lib/searchParams"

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

export const FEED_PAGE_SIZE = DEFAULT_PAGE_SIZE

const SORT_OPTIONS: readonly FeedSort[] = ["popular", "recent"]

export const DEFAULT_FEED_PARAMS: FeedUrlParams = {
  q: "",
  category: null,
  sort: "popular",
  page: 1,
}

export function parseFeedParams(
  search: string | URLSearchParams,
): FeedUrlParams {
  const params = toSearchParams(search)
  return {
    q: parseStringParam(params, "q"),
    category: parseEnumParam(params, "category", CATEGORIES, null),
    sort: parseEnumParam(params, "sort", SORT_OPTIONS, "popular") ?? "popular",
    page: parsePageParam(params),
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
  return buildSearchParams([
    ["q", params.q],
    ["category", params.category ?? undefined],
    ["sort", params.sort !== DEFAULT_FEED_PARAMS.sort ? params.sort : undefined],
    [
      "page",
      params.page !== DEFAULT_FEED_PARAMS.page ? String(params.page) : undefined,
    ],
  ])
}

export function withFeedParams(
  current: FeedUrlParams,
  patch: Partial<FeedUrlParams>,
): FeedUrlParams {
  const filterChanged = "q" in patch || "category" in patch || "sort" in patch
  return {
    ...current,
    ...patch,
    q: patch.q !== undefined ? patch.q.trim() : current.q,
    page:
      patch.page !== undefined ? patch.page : filterChanged ? 1 : current.page,
  }
}

export function useFeedParams() {
  const { params, apiParams, setParams } = useUrlParams({
    parse: parseFeedParams,
    toApi: toApiParams,
    build: buildFeedSearch,
    patch: withFeedParams,
  })

  const clearFilters = () => {
    setParams({ q: "", category: null, sort: "popular" })
  }

  return { params, apiParams, setParams, clearFilters }
}
