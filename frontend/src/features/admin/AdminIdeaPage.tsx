import { ArrowLeft, MessageCircle, Pin, ShieldAlert } from "lucide-react"
import { Link, useParams } from "react-router"
import AuthorLink from "@/components/AuthorLink"
import Avatar from "@/components/Avatar"
import CategoryTag from "@/components/CategoryTag"
import ErrorState from "@/components/ErrorState"
import PageHero from "@/components/PageHero"
import StatusBadge from "@/components/StatusBadge"
import AdminReviewComments from "@/features/admin/AdminReviewComments"
import AdminReviewSkeleton from "@/features/admin/AdminReviewSkeleton"
import DecisionCard from "@/features/admin/DecisionCard"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useIdea } from "@/features/ideas/useIdea"
import { displayName, formatDate } from "@/lib/format"
import { useDocumentTitle } from "@/lib/useDocumentTitle"
import NotFoundPage from "@/routes/NotFoundPage"

function AdminIdeaPage() {
  useDocumentTitle("Review proposal - IdeaHub")

  const { id } = useParams()
  const ideaId = Number(id)
  const { user } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const { idea, isLoading, isError, notFound, refetch } = useIdea(
    viewerId,
    ideaId,
  )

  const hero = (
    <>
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Admin dashboard
      </Link>
      <div className="mt-4">
        <PageHero title="Review proposal" tone="ink" />
      </div>
    </>
  )

  if (!Number.isFinite(ideaId) || ideaId <= 0 || notFound) {
    return <NotFoundPage />
  }

  if (isLoading) {
    return (
      <div>
        {hero}
        <div className="mt-6">
          <AdminReviewSkeleton />
        </div>
      </div>
    )
  }

  if (isError || !idea) {
    return (
      <div>
        {hero}
        <div className="mt-6">
          <ErrorState onRetry={() => void refetch()} />
        </div>
      </div>
    )
  }

  const author = idea.author
  const name = displayName(author ?? {})
  const metaParts = [
    idea.createdAt ? `Submitted ${formatDate(idea.createdAt)}` : null,
    idea.publishedAt ? `Published ${formatDate(idea.publishedAt)}` : null,
    idea.updatedAt ? `Updated ${formatDate(idea.updatedAt)}` : null,
  ].filter(Boolean)

  return (
    <div>
      {hero}

      <article className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          {idea.category ? <CategoryTag category={idea.category} /> : null}
          {idea.status ? <StatusBadge status={idea.status} /> : null}
          {idea.isFeatured ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink bg-lime px-2.5 py-1 font-mono text-xs text-ink">
              <Pin className="size-3.5" aria-hidden="true" />
              Pinned by the owner
            </span>
          ) : null}
        </div>

        <h2 className="mt-4 font-serif text-3xl leading-tight font-bold text-ink sm:text-4xl">
          {idea.title ?? ""}
        </h2>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Avatar name={name} avatarUrl={author?.avatarUrl} size="sm" />
          <AuthorLink
            authorId={author?.id}
            name={name}
            className="text-sm font-medium"
          />
          <span className="font-mono text-sm text-ink/70">
            @{author?.username ?? ""}
          </span>
        </div>

        {metaParts.length > 0 ? (
          <p className="mt-3 font-mono text-xs text-ink/70">
            {metaParts.join(" · ")}
          </p>
        ) : null}

        <p className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs text-ink">
          <MessageCircle className="size-4" aria-hidden="true" />
          {idea.voteCount ?? 0} votes · {idea.commentCount ?? 0} comments
        </p>

        <p className="mt-6 max-w-[65ch] whitespace-pre-wrap text-base leading-relaxed text-ink/85">
          {idea.description ?? ""}
        </p>

        {idea.status === "REJECTED" && idea.rejectionReason ? (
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
      </article>

      <DecisionCard idea={idea} viewerId={viewerId} />
      <AdminReviewComments ideaId={ideaId} viewerId={viewerId} />
    </div>
  )
}

export default AdminIdeaPage
