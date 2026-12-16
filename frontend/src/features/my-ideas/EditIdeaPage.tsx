import { ArrowLeft } from "lucide-react"
import { Link, useParams } from "react-router"
import ConfirmDialog from "@/components/ConfirmDialog"
import EmptyState from "@/components/EmptyState"
import ErrorState from "@/components/ErrorState"
import PageHero from "@/components/PageHero"
import { PencilPaperIllustration } from "@/components/illustrations"
import { Button } from "@/components/ui/button"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import IdeaForm from "@/features/ideas/IdeaForm"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useIdea } from "@/features/ideas/useIdea"
import EditIdeaNotice from "@/features/my-ideas/EditIdeaNotice"
import EditIdeaSkeleton from "@/features/my-ideas/EditIdeaSkeleton"
import { useEditIdeaForm } from "@/features/my-ideas/useEditIdeaForm"
import type { IdeaStatus } from "@/lib/status"
import { useDocumentTitle } from "@/lib/useDocumentTitle"
import NotFoundPage from "@/routes/NotFoundPage"

const SUBTITLES: Record<IdeaStatus, string> = {
  PENDING: "It is still waiting for review. Saving keeps it pending.",
  REJECTED: "Address the owner's feedback, then send it again.",
  APPROVED: "This idea is published.",
  ARCHIVED: "This idea is archived.",
}

const SUBMIT_LABELS: Record<IdeaStatus, string> = {
  PENDING: "Save changes",
  REJECTED: "Resubmit idea",
  APPROVED: "Save and resubmit",
  ARCHIVED: "Save changes",
}

function EditIdeaPage() {
  useDocumentTitle("Edit idea - IdeaHub")

  const { id } = useParams()
  const ideaId = Number(id)
  const { user, isLoading: userLoading } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const { idea, isLoading, isError, notFound, refetch } = useIdea(
    viewerId,
    ideaId,
  )
  const {
    pending,
    serverErrors,
    confirmOpen,
    onConfirmOpenChange,
    onSubmit,
    onConfirm,
  } = useEditIdeaForm(ideaId, viewerId, idea?.status)

  if (!Number.isFinite(ideaId) || ideaId <= 0 || notFound) {
    return <NotFoundPage />
  }

  if (isLoading || userLoading) {
    return <EditIdeaSkeleton />
  }

  if (isError || !idea) {
    return <ErrorState onRetry={() => void refetch()} />
  }

  const isAuthor =
    user != null && idea.author?.id != null && user.id === idea.author.id

  if (!isAuthor) {
    return <NotFoundPage />
  }

  const status = idea.status ?? "PENDING"

  return (
    <div>
      <Link
        to="/my-ideas"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        My ideas
      </Link>

      <div className="mt-4">
        <PageHero
          title="Edit your idea"
          subtitle={SUBTITLES[status]}
          tone="lime"
          illustration={<PencilPaperIllustration className="w-32" />}
        />
      </div>

      {status === "ARCHIVED" ? (
        <div className="mt-6">
          <EmptyState
            title="Archived ideas can't be edited."
            action={
              <Button
                asChild
                className="border border-ink bg-ink text-cream hover:bg-ink/85"
              >
                <Link to="/my-ideas">Back to my ideas</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
          <IdeaForm
            initialValues={{
              title: idea.title ?? "",
              description: idea.description ?? "",
              category: idea.category,
            }}
            submitLabel={SUBMIT_LABELS[status]}
            pending={pending}
            onSubmit={onSubmit}
            onCancelHref="/my-ideas"
            serverErrors={serverErrors}
            requireDirty={status === "PENDING" || status === "APPROVED"}
            notice={
              <EditIdeaNotice
                status={status}
                rejectionReason={idea.rejectionReason}
              />
            }
          />
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={onConfirmOpenChange}
        title="Send this idea back for review?"
        description="It will leave the public feed until the owner approves it again. Votes and comments are kept."
        confirmLabel="Save and resubmit"
        pending={pending}
        onConfirm={() => {
          void onConfirm()
        }}
      />
    </div>
  )
}

export default EditIdeaPage
