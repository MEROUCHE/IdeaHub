import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ApiError, get } from "@/api/client"
import type { components } from "@/api/schema"
import type { ViewerId } from "@/features/ideas/keys"
import { myIdeasKeys, type MyIdeasListParams } from "@/features/my-ideas/keys"

export type MyIdeaSummary = components["schemas"]["MyIdeaSummary"]
export type MyIdeasPage = components["schemas"]["PageResponseMyIdeaSummary"]

export function useMyIdeas(viewerId: ViewerId, params: MyIdeasListParams) {
  return useQuery<MyIdeasPage>({
    queryKey: myIdeasKeys.list(viewerId, params),
    queryFn: () => {
      const searchParams = new URLSearchParams()
      if (params.status) {
        searchParams.set("status", params.status)
      }
      searchParams.set("page", String(params.page))
      searchParams.set("size", String(params.size))
      return get<MyIdeasPage>(`/me/ideas?${searchParams.toString()}`)
    },
    placeholderData: keepPreviousData,
    retry: (failureCount, error) => {
      if (
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500
      ) {
        return false
      }
      return failureCount < 3
    },
  })
}
