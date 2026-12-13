import { useMemo } from "react"
import { useSearchParams } from "react-router"
import type {
  AdminIdeasListParams,
  AdminStatusFilter,
} from "@/features/admin/keys"
import { STATUS_ORDER } from "@/lib/status"

export interface AdminUrlParams {
  status: AdminStatusFilter
  q: string
  page: number
}

export const ADMIN_PAGE_SIZE = 10

export const DEFAULT_ADMIN_PARAMS: AdminUrlParams = {
  status: "PENDING",
  q: "",
  page: 1,
}

const STATUS_SET = new Set<string>([...STATUS_ORDER, "ALL"])

export function parseAdminParams(
  search: string | URLSearchParams,
): AdminUrlParams {
  const params =
    typeof search === "string"
      ? new URLSearchParams(search.startsWith("?") ? search.slice(1) : search)
      : search

  const rawStatus = params.get("status")
  const rawPage = Number.parseInt(params.get("page") ?? "", 10)

  return {
    status:
      rawStatus && STATUS_SET.has(rawStatus)
        ? (rawStatus as AdminStatusFilter)
        : "PENDING",
    q: params.get("q")?.trim() ?? "",
    page: Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1,
  }
}

export function toAdminApiParams(
  params: AdminUrlParams,
): AdminIdeasListParams {
  return {
    status: params.status,
    search: params.q ? params.q : undefined,
    page: params.page - 1,
    size: ADMIN_PAGE_SIZE,
  }
}

export function buildAdminSearch(params: AdminUrlParams): string {
  const searchParams = new URLSearchParams()
  if (params.status !== DEFAULT_ADMIN_PARAMS.status) {
    searchParams.set("status", params.status)
  }
  if (params.q) {
    searchParams.set("q", params.q)
  }
  if (params.page !== DEFAULT_ADMIN_PARAMS.page) {
    searchParams.set("page", String(params.page))
  }
  return searchParams.toString()
}

export function withAdminParams(
  current: AdminUrlParams,
  patch: Partial<AdminUrlParams>,
): AdminUrlParams {
  const filterChanged = "status" in patch || "q" in patch
  return {
    ...current,
    ...patch,
    q: patch.q !== undefined ? patch.q.trim() : current.q,
    page:
      patch.page !== undefined ? patch.page : filterChanged ? 1 : current.page,
  }
}

export function useAdminParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  const params = useMemo(() => parseAdminParams(searchParams), [searchParams])
  const apiParams = useMemo(() => toAdminApiParams(params), [params])

  const setParams = (patch: Partial<AdminUrlParams>) => {
    const next = withAdminParams(params, patch)
    const query = buildAdminSearch(next)
    setSearchParams(query ? `?${query}` : "", { replace: true })
  }

  const clearFilters = () => {
    setParams({ status: "PENDING", q: "" })
  }

  return { params, apiParams, setParams, clearFilters }
}
