import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { ApiError, put } from "@/api/client"
import type { IdeaFormValues } from "@/features/ideas/ideaSchema"
import { ideaKeys, type ViewerId } from "@/features/ideas/keys"
import type { IdeaDetail } from "@/features/ideas/useIdea"
import { myIdeasKeys } from "@/features/my-ideas/keys"
import type { IdeaStatus } from "@/lib/status"

export interface UpdateIdeaVariables {
  ideaId: number
  previousStatus: IdeaStatus
  values: IdeaFormValues
}

export function useUpdateIdea(viewerId: ViewerId) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: myIdeasKeys.all(viewerId),
    })
    void queryClient.invalidateQueries({ queryKey: ideaKeys.root })
  }

  return useMutation<IdeaDetail, ApiError, UpdateIdeaVariables>({
    mutationFn: ({ ideaId, values }) =>
      put<IdeaDetail>(`/ideas/${ideaId}`, values),
    onSuccess: (data, variables) => {
      queryClient.setQueryData<IdeaDetail>(
        ideaKeys.detail(viewerId, variables.ideaId),
        data,
      )
      invalidate()
      toast.success(
        variables.previousStatus === "PENDING"
          ? "Changes saved."
          : "Idea resubmitted for review.",
      )
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          toast.error("This idea is archived and can't be edited.")
          invalidate()
          return
        }
        if (error.status === 404) {
          toast.error("This idea no longer exists.")
          invalidate()
          void navigate("/my-ideas")
          return
        }
        if (
          error.status === 400 ||
          error.status === 401 ||
          error.status === 403
        ) {
          return
        }
      }
      toast.error("Could not save your idea. Please try again.")
    },
  })
}
