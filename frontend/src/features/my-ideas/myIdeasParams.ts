import { useMemo } from "react"
import { useSearchParams } from "react-router"
import type { MyIdeasListParams } from "@/features/my-ideas/keys"
import { STATUS_ORDER, type IdeaStatus } from "@/lib/status"

export interface MyIdeasUrlParams {
  status: IdeaStatus | null
  page: number
}

export const MY_IDEAS_PAGE_SIZE = 10

export const DEFAULT_MY_IDEAS_PARAMS: MyIdeasUrlParams = {
  status: null,
  page: 1,
}

const STATUS_SET = new Set<string>(STATUS_ORDER)

export function parseMyIdeasParams(
  search: string | URLSearchParams,
): MyIdeasUrlParams {
  const params =
    typeof search === "string"
      ? new URLSearchParams(search.startsWith("?") ? search.slice(1) : search)
      : search

  const rawStatus = params.get("status")
  const rawPage = Number.parseInt(params.get("page") ?? "", 10)

  return {
    status:
      rawStatus && STATUS_SET.has(rawStatus)
        ? (rawStatus as IdeaStatus)
        : null,
    page: Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1,
  }
}

export function toMyIdeasApiParams(
  params: MyIdeasUrlParams,
): MyIdeasListParams {
  return {
    status: params.status ?? undefined,
    page: params.page - 1,
    size: MY_IDEAS_PAGE_SIZE,
  }
}

export function buildMyIdeasSearch(params: MyIdeasUrlParams): string {
  const searchParams = new URLSearchParams()
  if (params.status) {
    searchParams.set("status", params.status)
  }
  if (params.page !== DEFAULT_MY_IDEAS_PARAMS.page) {
    searchParams.set("page", String(params.page))
  }
  return searchParams.toString()
}

export function withMyIdeasParams(
  current: MyIdeasUrlParams,
  patch: Partial<MyIdeasUrlParams>,
): MyIdeasUrlParams {
  const statusChanged = "status" in patch
  return {
    ...current,
    ...patch,
    page:
      patch.page !== undefined ? patch.page : statusChanged ? 1 : current.page,
  }
}

export function useMyIdeasParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  const params = useMemo(
    () => parseMyIdeasParams(searchParams),
    [searchParams],
  )
  const apiParams = useMemo(() => toMyIdeasApiParams(params), [params])

  const setParams = (patch: Partial<MyIdeasUrlParams>) => {
    const next = withMyIdeasParams(params, patch)
    const query = buildMyIdeasSearch(next)
    setSearchParams(query ? `?${query}` : "", { replace: true })
  }

  const showAll = () => {
    setParams({ status: null })
  }

  return { params, apiParams, setParams, showAll }
}
