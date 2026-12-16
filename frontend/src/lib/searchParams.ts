import { useSearchParams } from "react-router"

export const DEFAULT_PAGE_SIZE = 10

export type SearchInput = string | URLSearchParams

export function toSearchParams(search: SearchInput): URLSearchParams {
  return typeof search === "string"
    ? new URLSearchParams(search.startsWith("?") ? search.slice(1) : search)
    : search
}

export function parsePageParam(params: URLSearchParams): number {
  const rawPage = Number.parseInt(params.get("page") ?? "", 10)
  return Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1
}

export function parseStringParam(
  params: URLSearchParams,
  key: string,
): string {
  return params.get(key)?.trim() ?? ""
}

export function parseEnumParam<T extends string>(
  params: URLSearchParams,
  key: string,
  allowed: readonly T[],
  fallback: T | null,
): T | null {
  const raw = params.get(key)
  if (!raw) {
    return fallback
  }
  return allowed.find((option) => option === raw) ?? fallback
}

export function buildSearchParams(
  entries: readonly (readonly [string, string | undefined])[],
): string {
  const searchParams = new URLSearchParams()
  for (const [key, value] of entries) {
    if (value) {
      searchParams.set(key, value)
    }
  }
  return searchParams.toString()
}

export interface UrlParamsConfig<TParams, TApi> {
  parse: (search: URLSearchParams) => TParams
  toApi: (params: TParams) => TApi
  build: (params: TParams) => string
  patch: (current: TParams, patch: Partial<TParams>) => TParams
}

export function useUrlParams<TParams, TApi>({
  parse,
  toApi,
  build,
  patch,
}: UrlParamsConfig<TParams, TApi>) {
  const [searchParams, setSearchParams] = useSearchParams()

  const params = parse(searchParams)
  const apiParams = toApi(params)

  const setParams = (update: Partial<TParams>) => {
    const next = patch(params, update)
    const query = build(next)
    setSearchParams(query ? `?${query}` : "", { replace: true })
  }

  return { params, apiParams, setParams }
}
