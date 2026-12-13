import { useLocation, useNavigate } from "react-router"
import { toast } from "sonner"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { useToggleVote } from "@/features/ideas/useToggleVote"

export function useVoteAction() {
  const { user, isLoading } = useCurrentUser()
  const toggleVote = useToggleVote()
  const navigate = useNavigate()
  const location = useLocation()

  const handleToggleVote = (ideaId: number, hasVoted: boolean) => {
    if (isLoading) {
      return
    }
    if (!user) {
      toast.error("Log in to vote.")
      const next = encodeURIComponent(
        `${location.pathname}${location.search}`,
      )
      void navigate(`/login?next=${next}`)
      return
    }
    if (toggleVote.pendingIds.has(ideaId)) {
      return
    }
    toggleVote.mutate({ ideaId, hasVoted })
  }

  const isVotePending = (ideaId: number) => toggleVote.pendingIds.has(ideaId)

  return { handleToggleVote, isVotePending, user }
}
