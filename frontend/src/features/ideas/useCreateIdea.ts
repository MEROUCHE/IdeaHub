import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ApiError, post } from "@/api/client"
import type { IdeaDetail } from "@/features/ideas/useIdea"
import type { IdeaFormValues } from "@/features/ideas/ideaSchema"
import type { ViewerId } from "@/features/ideas/keys"
import { myIdeasKeys } from "@/features/my-ideas/keys"

export function useCreateIdea(viewerId: ViewerId) {
  const queryClient = useQueryClient()

  return useMutation<IdeaDetail, ApiError, IdeaFormValues>({
    mutationFn: (values) => post<IdeaDetail>("/ideas", values),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: myIdeasKeys.all(viewerId),
      })
      toast.success("Idea submitted for review.")
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        (error.status === 400 ||
          error.status === 401 ||
          error.status === 403)
      ) {
        return
      }
      toast.error("Could not submit your idea. Please try again.")
    },
  })
}
