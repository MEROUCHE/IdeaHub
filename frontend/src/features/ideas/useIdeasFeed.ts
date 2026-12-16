import {
  keepPreviousData,
  useQuery,
} from "@tanstack/react-query"
import { get } from "@/api/client"
import { shouldRetryQuery } from "@/api/queryPolicy"
import type { components } from "@/api/schema"
import type { FeedApiParams } from "@/features/ideas/feedParams"
import { ideaKeys, type ViewerId } from "@/features/ideas/keys"

export type IdeaPage = components["schemas"]["PageResponseIdeaSummary"]

export function useIdeasFeed(
  viewerId: ViewerId,
  params: FeedApiParams,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery<IdeaPage>({
    queryKey: ideaKeys.list(viewerId, params),
    enabled,
    queryFn: () => {
      const searchParams = new URLSearchParams()
      if (params.search) {
        searchParams.set("search", params.search)
      }
      if (params.category) {
        searchParams.set("category", params.category)
      }
      if (params.authorId != null) {
        searchParams.set("authorId", String(params.authorId))
      }
      searchParams.set("sort", params.sort)
      searchParams.set("page", String(params.page))
      searchParams.set("size", String(params.size))
      return get<IdeaPage>(`/ideas?${searchParams.toString()}`)
    },
    placeholderData: keepPreviousData,
    retry: shouldRetryQuery,
  })
}
