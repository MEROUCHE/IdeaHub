import type { MyIdeasListParams } from "@/features/my-ideas/keys"
import {
  buildSearchParams,
  DEFAULT_PAGE_SIZE,
  parseEnumParam,
  parsePageParam,
  toSearchParams,
  useUrlParams,
} from "@/lib/searchParams"
import { STATUS_ORDER, type IdeaStatus } from "@/lib/status"

export interface MyIdeasUrlParams {
  status: IdeaStatus | null
  page: number
}

export const DEFAULT_MY_IDEAS_PARAMS: MyIdeasUrlParams = {
  status: null,
  page: 1,
}

export function parseMyIdeasParams(
  search: string | URLSearchParams,
): MyIdeasUrlParams {
  const params = toSearchParams(search)
  return {
    status: parseEnumParam(params, "status", STATUS_ORDER, null),
    page: parsePageParam(params),
  }
}

export function toMyIdeasApiParams(
  params: MyIdeasUrlParams,
): MyIdeasListParams {
  return {
    status: params.status ?? undefined,
    page: params.page - 1,
    size: DEFAULT_PAGE_SIZE,
  }
}

export function buildMyIdeasSearch(params: MyIdeasUrlParams): string {
  return buildSearchParams([
    ["status", params.status ?? undefined],
    [
      "page",
      params.page !== DEFAULT_MY_IDEAS_PARAMS.page
        ? String(params.page)
        : undefined,
    ],
  ])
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
  const { params, apiParams, setParams } = useUrlParams({
    parse: parseMyIdeasParams,
    toApi: toMyIdeasApiParams,
    build: buildMyIdeasSearch,
    patch: withMyIdeasParams,
  })

  const showAll = () => {
    setParams({ status: null })
  }

  return { params, apiParams, setParams, showAll }
}
