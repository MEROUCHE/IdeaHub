import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ApiError, del } from "@/api/client"
import { updateIdeaInCaches } from "@/features/ideas/cache"
import type { ViewerId } from "@/features/ideas/keys"
import { commentKeys } from "@/features/comments/keys"
import { handleCommentMutationError } from "@/features/comments/mutationErrors"

export interface DeleteCommentVariables {
  ideaId: number
  commentId: number
}

export function useDeleteComment(viewerId: ViewerId) {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, DeleteCommentVariables>({
    mutationFn: ({ commentId }) => del<void>(`/comments/${commentId}`),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: commentKeys.list(viewerId, variables.ideaId),
      })
      updateIdeaInCaches(queryClient, variables.ideaId, (idea) => ({
        ...idea,
        commentCount: Math.max(0, (idea.commentCount ?? 0) - 1),
      }))
    },
    onError: (error) => {
      handleCommentMutationError(error, queryClient)
    },
  })
}
