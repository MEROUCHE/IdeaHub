import { ArrowUpRight, MessageCircle, Pin } from "lucide-react"
import { Link } from "react-router"
import type { components } from "@/api/schema"
import AuthorLink from "@/components/AuthorLink"
import Avatar from "@/components/Avatar"
import CategoryTag from "@/components/CategoryTag"
import VoteButton from "@/components/VoteButton"
import { displayName, formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

export type IdeaSummary = components["schemas"]["IdeaSummary"]

interface IdeaCardProps {
  idea: IdeaSummary
  onToggleVote: (ideaId: number, hasVoted: boolean) => void
  votePending?: boolean
}

function IdeaCard({ idea, onToggleVote, votePending = false }: IdeaCardProps) {
  const ideaId = idea.id ?? 0
  const author = idea.author
  const name = displayName(author ?? {})
  const date = formatDate(idea.publishedAt ?? "")
  const commentCount = idea.commentCount ?? 0
  const commentLabel =
    commentCount === 1 ? "1 comment" : `${commentCount} comments`

  return (
    <article className="motion-card-hover relative flex overflow-hidden rounded-[14px] border border-ink shadow-hard">
      {idea.isFeatured ? (
        <div className="flex w-24 shrink-0 flex-col justify-center gap-2 border-r border-ink bg-lime p-3 sm:w-40 sm:p-4">
          <Pin className="size-4 text-ink" aria-hidden="true" />
          <p className="font-mono text-[11px] leading-snug text-ink sm:text-xs">
            Pinned by the owner
          </p>
        </div>
      ) : null}

      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col p-5 min-[640px]:flex-row min-[640px]:gap-4 sm:p-6",
          idea.isFeatured ? "bg-lavender" : "bg-card",
        )}
      >
        <div className="min-w-0 flex-1">
          {idea.category ? <CategoryTag category={idea.category} /> : null}
          <h2 className="mt-3 font-serif text-2xl leading-tight font-bold text-ink sm:text-[28px]">
            <Link
              to={`/ideas/${ideaId}`}
              className="after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-brand"
            >
              {idea.title ?? ""}
              <ArrowUpRight
                className="mb-1 ml-1 inline size-5"
                aria-hidden="true"
              />
            </Link>
          </h2>
          <p className="mt-2 line-clamp-2 text-sm text-ink/80">
            {idea.excerpt ?? ""}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Avatar name={name} avatarUrl={author?.avatarUrl} size="sm" />
            <AuthorLink
              authorId={author?.id}
              name={name}
              className="text-sm"
            />
            {date ? (
              <>
                <span aria-hidden="true">•</span>
                <span className="text-sm text-ink/70">{date}</span>
              </>
            ) : null}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3 pt-3 min-[640px]:flex-col min-[640px]:items-end min-[640px]:gap-2 min-[640px]:pt-0">
          <VoteButton
            count={idea.voteCount ?? 0}
            hasVoted={idea.hasVoted ?? false}
            pending={votePending}
            onToggle={(hasVoted) => onToggleVote(ideaId, hasVoted)}
          />
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink">
            <MessageCircle className="size-4" aria-hidden="true" />
            {commentLabel}
          </span>
        </div>
      </div>
    </article>
  )
}

export default IdeaCard
