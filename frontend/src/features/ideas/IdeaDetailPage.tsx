import { ArrowLeft } from "lucide-react"
import { Link, useParams } from "react-router"
import ErrorState from "@/components/ErrorState"
import DiscussionCard from "@/features/comments/DiscussionCard"
import IdeaDetailArticle from "@/features/ideas/IdeaDetailArticle"
import IdeaDetailSkeleton from "@/features/ideas/IdeaDetailSkeleton"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useIdea } from "@/features/ideas/useIdea"
import { useVoteAction } from "@/features/ideas/useVoteAction"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { useDocumentTitle } from "@/lib/useDocumentTitle"
import NotFoundPage from "@/routes/NotFoundPage"

function IdeaDetailPage() {
  const { id } = useParams()
  const ideaId = Number(id)
  const { user } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const { idea, isLoading, isError, notFound, refetch } = useIdea(
    viewerId,
    ideaId,
  )
  const { handleToggleVote, isVotePending } = useVoteAction()

  useDocumentTitle(idea?.title ? `${idea.title} - IdeaHub` : "IdeaHub")

  if (!Number.isFinite(ideaId) || ideaId <= 0 || notFound) {
    return <NotFoundPage />
  }

  if (isLoading) {
    return <IdeaDetailSkeleton />
  }

  if (isError || !idea) {
    return <ErrorState onRetry={() => void refetch()} />
  }

  const author = idea.author
  const isAuthor = user != null && author?.id != null && user.id === author.id
  const isAdmin = user?.role === "ADMIN"

  return (
    <div>
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to feed
      </Link>

      <IdeaDetailArticle
        idea={idea}
        ideaId={ideaId}
        isAuthor={isAuthor}
        isAdmin={isAdmin}
        votePending={isVotePending(ideaId)}
        onToggleVote={(hasVoted) => handleToggleVote(ideaId, hasVoted)}
      />

      <DiscussionCard
        ideaId={ideaId}
        status={idea.status}
        commentCount={idea.commentCount ?? 0}
      />
    </div>
  )
}

export default IdeaDetailPage
