import type {
  AdminIdeasListParams,
  AdminStatusFilter,
} from "@/features/admin/keys"
import {
  buildSearchParams,
  DEFAULT_PAGE_SIZE,
  parseEnumParam,
  parsePageParam,
  parseStringParam,
  toSearchParams,
  useUrlParams,
} from "@/lib/searchParams"
import { STATUS_ORDER } from "@/lib/status"

interface AdminUrlParams {
  status: AdminStatusFilter
  q: string
  page: number
}

const DEFAULT_ADMIN_PARAMS: AdminUrlParams = {
  status: "PENDING",
  q: "",
  page: 1,
}

const STATUS_FILTERS: readonly AdminStatusFilter[] = [...STATUS_ORDER, "ALL"]

function parseAdminParams(
  search: string | URLSearchParams,
): AdminUrlParams {
  const params = toSearchParams(search)
  return {
    status:
      parseEnumParam(params, "status", STATUS_FILTERS, "PENDING") ?? "PENDING",
    q: parseStringParam(params, "q"),
    page: parsePageParam(params),
  }
}

function toAdminApiParams(params: AdminUrlParams): AdminIdeasListParams {
  return {
    status: params.status,
    search: params.q ? params.q : undefined,
    page: params.page - 1,
    size: DEFAULT_PAGE_SIZE,
  }
}

function buildAdminSearch(params: AdminUrlParams): string {
  return buildSearchParams([
    [
      "status",
      params.status !== DEFAULT_ADMIN_PARAMS.status ? params.status : undefined,
    ],
    ["q", params.q],
    [
      "page",
      params.page !== DEFAULT_ADMIN_PARAMS.page
        ? String(params.page)
        : undefined,
    ],
  ])
}

function withAdminParams(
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
  const { params, apiParams, setParams } = useUrlParams({
    parse: parseAdminParams,
    toApi: toAdminApiParams,
    build: buildAdminSearch,
    patch: withAdminParams,
  })

  const clearFilters = () => {
    setParams({ status: "PENDING", q: "" })
  }

  return { params, apiParams, setParams, clearFilters }
}
