import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { ApiError, post } from "@/api/client"
import { invalidateAdminData } from "@/features/admin/keys"
import { ideaKeys, type ViewerId } from "@/features/ideas/keys"
import type { IdeaDetail } from "@/features/ideas/useIdea"

export type IdeaDecisionAction = "approve" | "reject" | "pin" | "unpin" | "archive"

export interface IdeaDecisionVariables {
  ideaId: number
  action: IdeaDecisionAction
  reason?: string
}

const ACTION_PATHS: Record<IdeaDecisionAction, string> = {
  approve: "approve",
  reject: "reject",
  pin: "pin",
  unpin: "unpin",
  archive: "archive",
}

const SUCCESS_TOASTS: Record<IdeaDecisionAction, string> = {
  approve: "Idea approved and published.",
  reject: "Idea rejected.",
  pin: "Idea pinned to the top of the feed.",
  unpin: "Idea unpinned.",
  archive: "Idea archived.",
}

export function useIdeaDecision(viewerId: ViewerId) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation<IdeaDetail, ApiError, IdeaDecisionVariables>({
    mutationFn: ({ ideaId, action, reason }) =>
      post<IdeaDetail>(
        `/admin/ideas/${ideaId}/${ACTION_PATHS[action]}`,
        action === "reject" ? { reason } : undefined,
      ),
    onSuccess: (data, variables) => {
      queryClient.setQueryData<IdeaDetail>(
        ideaKeys.detail(viewerId, variables.ideaId),
        data,
      )
      invalidateAdminData(queryClient, viewerId)
      toast.success(SUCCESS_TOASTS[variables.action])
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          toast.error("This idea was changed by someone else. Refreshing.")
          invalidateAdminData(queryClient, viewerId)
          return
        }
        if (error.status === 404) {
          toast.error("This idea no longer exists.")
          void navigate("/admin")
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
      toast.error("Something went wrong. Please try again.")
    },
  })
}
