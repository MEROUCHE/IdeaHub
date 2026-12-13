import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ApiError, put } from "@/api/client"
import type { ViewerId } from "@/features/ideas/keys"
import { commentKeys } from "@/features/comments/keys"
import { handleCommentMutationError } from "@/features/comments/mutationErrors"
import type { CommentDto } from "@/features/comments/useComments"

export interface EditCommentVariables {
  ideaId: number
  commentId: number
  content: string
}

export function useEditComment(viewerId: ViewerId) {
  const queryClient = useQueryClient()

  return useMutation<CommentDto, ApiError, EditCommentVariables>({
    mutationFn: ({ commentId, content }) =>
      put<CommentDto>(`/comments/${commentId}`, { content }),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: commentKeys.list(viewerId, variables.ideaId),
      })
    },
    onError: (error) => {
      handleCommentMutationError(error, queryClient)
    },
  })
}
