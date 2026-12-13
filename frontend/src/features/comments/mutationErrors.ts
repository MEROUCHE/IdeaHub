import type { QueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ApiError } from "@/api/client"
import { ideaKeys } from "@/features/ideas/keys"

export function handleCommentMutationError(
  error: unknown,
  queryClient: QueryClient,
) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      toast.error("This idea is no longer available.")
      void queryClient.invalidateQueries({ queryKey: ideaKeys.root })
      return
    }
    if (error.status === 409) {
      toast.error("This idea is archived. New comments are closed.")
      void queryClient.invalidateQueries({ queryKey: ideaKeys.root })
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
}

export function commentFieldErrors(
  error: unknown,
): Record<string, string> {
  return error instanceof ApiError ? { ...(error.errors ?? {}) } : {}
}
