import { useQuery } from "@tanstack/react-query"
import { ApiError, get } from "@/api/client"
import { shouldRetryQuery } from "@/api/queryPolicy"
import type { components } from "@/api/schema"
import { ideaKeys, type ViewerId } from "@/features/ideas/keys"

export type IdeaDetail = components["schemas"]["IdeaDetail"]

export function useIdea(viewerId: ViewerId, ideaId: number) {
  const query = useQuery<IdeaDetail>({
    queryKey: ideaKeys.detail(viewerId, ideaId),
    queryFn: () => get<IdeaDetail>(`/ideas/${ideaId}`),
    enabled: Number.isFinite(ideaId) && ideaId > 0,
    retry: shouldRetryQuery,
  })

  const notFound =
    query.error instanceof ApiError && query.error.status === 404

  return {
    idea: query.data,
    isLoading: query.isPending,
    isError: query.isError,
    notFound,
    refetch: query.refetch,
  }
}
