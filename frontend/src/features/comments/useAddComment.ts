import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ApiError, post } from "@/api/client"
import { updateIdeaInCaches } from "@/features/ideas/cache"
import type { ViewerId } from "@/features/ideas/keys"
import { commentKeys } from "@/features/comments/keys"
import { handleCommentMutationError } from "@/features/comments/mutationErrors"
import type { CommentDto } from "@/features/comments/useComments"

export interface AddCommentVariables {
  ideaId: number
  content: string
}

export function useAddComment(viewerId: ViewerId) {
  const queryClient = useQueryClient()

  return useMutation<CommentDto, ApiError, AddCommentVariables>({
    mutationFn: ({ ideaId, content }) =>
      post<CommentDto>(`/ideas/${ideaId}/comments`, { content }),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: commentKeys.list(viewerId, variables.ideaId),
      })
      updateIdeaInCaches(queryClient, variables.ideaId, (idea) => ({
        ...idea,
        commentCount: (idea.commentCount ?? 0) + 1,
      }))
    },
    onError: (error) => {
      handleCommentMutationError(error, queryClient)
    },
  })
}
