import {
  ArrowLeft,
  ArrowUpRight,
  MessageCircle,
  Pin,
  ShieldAlert,
} from "lucide-react"
import { Link, useParams } from "react-router"
import Avatar from "@/components/Avatar"
import CategoryTag from "@/components/CategoryTag"
import ErrorState from "@/components/ErrorState"
import StatusBadge from "@/components/StatusBadge"
import VoteButton from "@/components/VoteButton"
import { Button } from "@/components/ui/button"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import IdeaDetailSkeleton from "@/features/ideas/IdeaDetailSkeleton"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useIdea } from "@/features/ideas/useIdea"
import { useVoteAction } from "@/features/ideas/useVoteAction"
import { displayName, formatDate } from "@/lib/format"
import { useDocumentTitle } from "@/lib/useDocumentTitle"
import { cn } from "@/lib/utils"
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

  const status = idea.status
  const showStatusBadge = status !== undefined && status !== "APPROVED"
  const votingDisabled = showStatusBadge
  const disabledReason =
    status === "ARCHIVED"
      ? "This idea is archived and no longer accepts votes."
      : "Voting opens once the idea is published."
  const author = idea.author
  const name = displayName(author ?? {})
  const date = formatDate(idea.publishedAt ?? "")
  const commentCount = idea.commentCount ?? 0
  const commentLabel =
    commentCount === 1 ? "1 comment" : `${commentCount} comments`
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

      <article
        className={cn(
          "mt-4 rounded-[14px] border border-ink p-6 shadow-hard sm:p-8",
          idea.isFeatured ? "bg-lavender" : "bg-card",
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          {idea.isFeatured ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink bg-lime px-2.5 py-1 font-mono text-xs text-ink">
              <Pin className="size-3.5" aria-hidden="true" />
              Pinned by the owner
            </span>
          ) : null}
          {idea.category ? <CategoryTag category={idea.category} /> : null}
        </div>

        <h1 className="mt-4 font-serif text-3xl leading-tight font-bold text-ink sm:text-4xl">
          {idea.title ?? ""}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Avatar name={name} avatarUrl={author?.avatarUrl} size="sm" />
          <span className="text-sm font-medium text-ink">{name}</span>
          {showStatusBadge && status ? (
            <>
              <span aria-hidden="true">•</span>
              <StatusBadge status={status} />
            </>
          ) : date ? (
            <>
              <span aria-hidden="true">•</span>
              <span className="text-sm text-ink/70">{date}</span>
            </>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <VoteButton
            count={idea.voteCount ?? 0}
            hasVoted={idea.hasVoted ?? false}
            pending={isVotePending(ideaId)}
            disabled={votingDisabled}
            disabledReason={votingDisabled ? disabledReason : undefined}
            onToggle={(hasVoted) => handleToggleVote(ideaId, hasVoted)}
          />
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink">
            <MessageCircle className="size-4" aria-hidden="true" />
            {commentLabel}
          </span>
        </div>

        <p className="mt-6 max-w-[65ch] whitespace-pre-wrap text-base leading-relaxed text-ink/85">
          {idea.description ?? ""}
        </p>

        {status === "REJECTED" && idea.rejectionReason ? (
          <div className="mt-6 flex gap-3 rounded-[10px] border border-ink bg-cream p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ink bg-peach text-ink">
              <ShieldAlert className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-lg font-bold text-ink">
                Reason from the owner
              </h2>
              <p className="mt-1 text-sm whitespace-pre-wrap text-ink/80">
                {idea.rejectionReason}
              </p>
            </div>
          </div>
        ) : null}

        {isAuthor || isAdmin ? (
          <div className="mt-6 flex flex-wrap gap-3">
            {isAuthor ? (
              <Button
                asChild
                variant="outline"
                className="border-ink bg-white text-ink hover:bg-lavender"
              >
                <Link to={`/my-ideas/${ideaId}/edit`}>
                  Edit idea
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
            {isAdmin ? (
              <Button
                asChild
                className="border border-ink bg-ink text-cream hover:bg-ink/85"
              >
                <Link to={`/admin/ideas/${ideaId}`}>Review</Link>
              </Button>
            ) : null}
          </div>
        ) : null}
      </article>

      <section className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
        <h2 className="font-serif text-2xl font-bold text-ink">Discussion</h2>
        <p className="mt-1 font-mono text-sm text-ink/70">
          {commentCount} comments
        </p>
        <p className="mt-4 text-ink/70">
          Comments are coming in the next step.
        </p>
      </section>
    </div>
  )
}

export default IdeaDetailPage
