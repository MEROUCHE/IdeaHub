import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { get } from "@/api/client"
import { shouldRetryQuery } from "@/api/queryPolicy"
import type { components } from "@/api/schema"
import { adminKeys, type AdminIdeasListParams } from "@/features/admin/keys"
import type { ViewerId } from "@/features/ideas/keys"

export type AdminIdeaSummary = components["schemas"]["AdminIdeaSummary"]
export type AdminIdeasPage =
  components["schemas"]["PageResponseAdminIdeaSummary"]

export function useAdminIdeas(
  viewerId: ViewerId,
  params: AdminIdeasListParams,
) {
  return useQuery<AdminIdeasPage>({
    queryKey: adminKeys.ideas(viewerId, params),
    queryFn: () => {
      const searchParams = new URLSearchParams()
      searchParams.set("status", params.status)
      if (params.search) {
        searchParams.set("search", params.search)
      }
      searchParams.set("page", String(params.page))
      searchParams.set("size", String(params.size))
      return get<AdminIdeasPage>(`/admin/ideas?${searchParams.toString()}`)
    },
    placeholderData: keepPreviousData,
    retry: shouldRetryQuery,
  })
}
