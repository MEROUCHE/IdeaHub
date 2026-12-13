import { useInfiniteQuery } from "@tanstack/react-query"
import { ApiError, get } from "@/api/client"
import type { components } from "@/api/schema"
import { commentKeys } from "@/features/comments/keys"
import type { ViewerId } from "@/features/ideas/keys"

export type CommentDto = components["schemas"]["CommentDto"]
export type CommentsPage = components["schemas"]["PageResponseCommentDto"]

export const COMMENTS_PAGE_SIZE = 10

export function useComments(viewerId: ViewerId, ideaId: number) {
  return useInfiniteQuery<CommentsPage>({
    queryKey: commentKeys.list(viewerId, ideaId),
    queryFn: ({ pageParam }) =>
      get<CommentsPage>(
        `/ideas/${ideaId}/comments?page=${pageParam}&size=${COMMENTS_PAGE_SIZE}`,
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const page = lastPage.page ?? 0
      const totalPages = lastPage.totalPages ?? 0
      return page + 1 < totalPages ? page + 1 : undefined
    },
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
