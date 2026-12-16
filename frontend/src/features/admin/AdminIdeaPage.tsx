import { ArrowLeft } from "lucide-react"
import { Link, useParams } from "react-router"
import ErrorState from "@/components/ErrorState"
import PageHero from "@/components/PageHero"
import AdminIdeaSummaryCard from "@/features/admin/AdminIdeaSummaryCard"
import AdminReviewComments from "@/features/admin/AdminReviewComments"
import AdminReviewSkeleton from "@/features/admin/AdminReviewSkeleton"
import DecisionCard from "@/features/admin/DecisionCard"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useIdea } from "@/features/ideas/useIdea"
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

  return (
    <div>
      {hero}
      <AdminIdeaSummaryCard idea={idea} />
      <DecisionCard idea={idea} viewerId={viewerId} />
      <AdminReviewComments ideaId={ideaId} viewerId={viewerId} />
    </div>
  )
}

export default AdminIdeaPage
