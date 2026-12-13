import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ApiError, del } from "@/api/client"
import { ideaKeys, type ViewerId } from "@/features/ideas/keys"
import { myIdeasKeys } from "@/features/my-ideas/keys"
import type { IdeaStatus } from "@/lib/status"

export interface WithdrawIdeaVariables {
  ideaId: number
  status: IdeaStatus
}

export function useWithdrawIdea(viewerId: ViewerId) {
  const queryClient = useQueryClient()

  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: myIdeasKeys.all(viewerId),
    })
    void queryClient.invalidateQueries({ queryKey: ideaKeys.root })
  }

  return useMutation<void, ApiError, WithdrawIdeaVariables>({
    mutationFn: ({ ideaId }) => del<void>(`/ideas/${ideaId}`),
    onSuccess: (_data, variables) => {
      invalidate()
      toast.success(
        variables.status === "APPROVED"
          ? "Idea withdrawn and archived."
          : "Idea deleted.",
      )
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          toast.error("This idea is already archived.")
          invalidate()
          return
        }
        if (error.status === 404) {
          toast.error("This idea no longer exists.")
          invalidate()
          return
        }
        if (error.status === 401 || error.status === 403) {
          return
        }
      }
      toast.error("Could not remove the idea. Please try again.")
    },
  })
}
