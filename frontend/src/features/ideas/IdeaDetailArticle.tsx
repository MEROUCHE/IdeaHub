import { ArrowUpRight, MessageCircle, Pin } from "lucide-react"
import { Link } from "react-router"
import AuthorLink from "@/components/AuthorLink"
import Avatar from "@/components/Avatar"
import CategoryTag from "@/components/CategoryTag"
import RejectionReasonNotice from "@/components/RejectionReasonNotice"
import StatusBadge from "@/components/StatusBadge"
import VoteButton from "@/components/VoteButton"
import { Button } from "@/components/ui/button"
import type { IdeaDetail } from "@/features/ideas/useIdea"
import { displayName, formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

interface IdeaDetailArticleProps {
  idea: IdeaDetail
  ideaId: number
  isAuthor: boolean
  isAdmin: boolean
  votePending: boolean
  onToggleVote: (hasVoted: boolean) => void
}

function IdeaDetailArticle({
  idea,
  ideaId,
  isAuthor,
  isAdmin,
  votePending,
  onToggleVote,
}: IdeaDetailArticleProps) {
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

  return (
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
        <AuthorLink
          authorId={author?.id}
          name={name}
          className="text-sm font-medium"
        />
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
          pending={votePending}
          disabled={votingDisabled}
          disabledReason={votingDisabled ? disabledReason : undefined}
          onToggle={onToggleVote}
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
        <RejectionReasonNotice reason={idea.rejectionReason} className="mt-6" />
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
  )
}

export default IdeaDetailArticle
