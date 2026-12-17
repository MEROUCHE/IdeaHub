import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { ApiError, del, put } from "@/api/client"
import type { components } from "@/api/schema"
import {
  isPopularFeedListKey,
  restoreIdeaCaches,
  snapshotIdeaCaches,
  updateIdeaInCaches,
  type IdeaCacheSnapshot,
} from "@/features/ideas/cache"
import { ideaKeys } from "@/features/ideas/keys"

export type VoteResponse = components["schemas"]["VoteResponse"]

export interface ToggleVoteVariables {
  ideaId: number
  hasVoted: boolean
}

interface ToggleVoteContext {
  snapshot: IdeaCacheSnapshot
}

let refetchTimer: ReturnType<typeof setTimeout> | null = null
let votesInFlight = 0

function schedulePopularRefetch(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  if (refetchTimer != null) {
    clearTimeout(refetchTimer)
  }
  refetchTimer = setTimeout(() => {
    refetchTimer = null
    if (votesInFlight > 0) {
      schedulePopularRefetch(queryClient)
      return
    }
    void queryClient.invalidateQueries({
      predicate: (query) => isPopularFeedListKey(query.queryKey),
      refetchType: "active",
    })
  }, 1200)
}

export function useToggleVote() {
  const queryClient = useQueryClient()
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(
    new Set(),
  )

  const mutation = useMutation<
    VoteResponse,
    ApiError,
    ToggleVoteVariables,
    ToggleVoteContext
  >({
    mutationKey: ["ideas", "vote"],
    mutationFn: ({ ideaId, hasVoted }) =>
      hasVoted
        ? del<VoteResponse>(`/ideas/${ideaId}/vote`)
        : put<VoteResponse>(`/ideas/${ideaId}/vote`),
    onMutate: async ({ ideaId, hasVoted }) => {
      votesInFlight += 1
      setPendingIds((previous) => new Set(previous).add(ideaId))
      await queryClient.cancelQueries({ queryKey: ideaKeys.root })
      const snapshot = snapshotIdeaCaches(queryClient)
      updateIdeaInCaches(queryClient, ideaId, (idea) => ({
        ...idea,
        hasVoted: !hasVoted,
        voteCount: Math.max(
          0,
          (idea.voteCount ?? 0) + (hasVoted ? -1 : 1),
        ),
      }))
      return { snapshot }
    },
    onSuccess: (data, variables) => {
      updateIdeaInCaches(queryClient, variables.ideaId, (idea) => ({
        ...idea,
        hasVoted: data.hasVoted ?? !variables.hasVoted,
        voteCount: data.voteCount ?? idea.voteCount,
      }))
    },
    onError: (error, _variables, context) => {
      if (context) {
        restoreIdeaCaches(queryClient, context.snapshot)
      }
      if (error instanceof ApiError) {
        if (error.status === 409) {
          toast.error("This idea is archived and no longer accepts votes.")
          void queryClient.invalidateQueries({ queryKey: ideaKeys.root })
          return
        }
        if (error.status === 404) {
          toast.error("This idea is no longer available.")
          void queryClient.invalidateQueries({ queryKey: ideaKeys.root })
          return
        }
        if (error.status === 401 || error.status === 403) {
          return
        }
      }
      toast.error("Could not update your vote. Please try again.")
    },
    onSettled: (_data, _error, variables) => {
      votesInFlight = Math.max(0, votesInFlight - 1)
      schedulePopularRefetch(queryClient)
      setPendingIds((previous) => {
        const next = new Set(previous)
        next.delete(variables.ideaId)
        return next
      })
    },
  })

  return { ...mutation, pendingIds }
}
