import { Link } from "react-router"
import CategoryTag from "@/components/CategoryTag"
import RejectionReasonNotice from "@/components/RejectionReasonNotice"
import StatusBadge from "@/components/StatusBadge"
import type { ViewerId } from "@/features/ideas/keys"
import MyIdeaActions from "@/features/my-ideas/MyIdeaActions"
import type { MyIdeaSummary } from "@/features/my-ideas/useMyIdeas"
import { formatDate } from "@/lib/format"

interface MyIdeaCardProps {
  idea: MyIdeaSummary
  viewerId: ViewerId
}

function MyIdeaCard({ idea, viewerId }: MyIdeaCardProps) {
  const ideaId = idea.id ?? 0
  const status = idea.status

  const metaParts = [
    `Submitted ${formatDate(idea.createdAt ?? "")}`,
    ...(idea.publishedAt
      ? [`Published ${formatDate(idea.publishedAt)}`]
      : []),
    `${idea.voteCount ?? 0} ${idea.voteCount === 1 ? "vote" : "votes"}`,
    `${idea.commentCount ?? 0} ${idea.commentCount === 1 ? "comment" : "comments"}`,
  ]

  return (
    <article className="motion-card-hover rounded-[14px] border border-ink bg-card p-5 shadow-hard sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {idea.category ? <CategoryTag category={idea.category} /> : <span />}
        {status ? <StatusBadge status={status} /> : null}
      </div>

      <h2 className="mt-3 font-serif text-xl leading-tight font-bold text-ink sm:text-2xl">
        <Link to={`/ideas/${ideaId}`} className="hover:underline">
          {idea.title ?? ""}
        </Link>
      </h2>

      <p className="mt-2 font-mono text-xs text-ink/70">
        {metaParts.join(" · ")}
      </p>

      {status === "REJECTED" && idea.rejectionReason ? (
        <RejectionReasonNotice
          reason={idea.rejectionReason}
          titleAs="h3"
          className="mt-4"
        />
      ) : null}

      <MyIdeaActions ideaId={ideaId} status={status} viewerId={viewerId} />
    </article>
  )
}

export default MyIdeaCard
