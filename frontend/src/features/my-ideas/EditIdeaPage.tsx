import { ArrowLeft, ShieldAlert, TriangleAlert } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { ApiError } from "@/api/client"
import ConfirmDialog from "@/components/ConfirmDialog"
import EmptyState from "@/components/EmptyState"
import ErrorState from "@/components/ErrorState"
import PageHero from "@/components/PageHero"
import { PencilPaperIllustration } from "@/components/illustrations"
import { Button } from "@/components/ui/button"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import IdeaForm from "@/features/ideas/IdeaForm"
import type { IdeaFormValues } from "@/features/ideas/ideaSchema"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useIdea } from "@/features/ideas/useIdea"
import { useUpdateIdea } from "@/features/ideas/useUpdateIdea"
import { getProblemFieldErrors } from "@/lib/formErrors"
import type { IdeaStatus } from "@/lib/status"
import { useDocumentTitle } from "@/lib/useDocumentTitle"
import EditIdeaSkeleton from "@/features/my-ideas/EditIdeaSkeleton"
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

function NoticeBox({
  icon,
  children,
}: {
  icon: "shield" | "triangle"
  children: React.ReactNode
}) {
  const Icon = icon === "shield" ? ShieldAlert : TriangleAlert
  return (
    <div className="flex gap-3 rounded-[10px] border border-ink bg-cream p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ink bg-peach text-ink">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="text-sm text-ink">{children}</div>
    </div>
  )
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
  const updateIdea = useUpdateIdea(viewerId)
  const navigate = useNavigate()

  const [serverErrors, setServerErrors] =
    useState<Record<string, string>>({})
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingValues, setPendingValues] =
    useState<IdeaFormValues | null>(null)

  const saveIdea = async (values: IdeaFormValues): Promise<boolean> => {
    if (!idea?.status) {
      return false
    }
    try {
      await updateIdea.mutateAsync({
        ideaId,
        previousStatus: idea.status,
        values,
      })
      void navigate("/my-ideas")
      return true
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        const { fieldErrors } = getProblemFieldErrors(
          error,
          "Could not save your idea. Please try again.",
        )
        if (Object.keys(fieldErrors).length > 0) {
          setServerErrors(fieldErrors)
        }
      }
      return false
    }
  }

  const onSubmit = async (values: IdeaFormValues) => {
    setServerErrors({})
    if (idea?.status === "APPROVED") {
      setPendingValues(values)
      setConfirmOpen(true)
      return
    }
    await saveIdea(values)
  }

  const onConfirm = async () => {
    if (!pendingValues) {
      return
    }
    const saved = await saveIdea(pendingValues)
    if (saved) {
      setConfirmOpen(false)
    }
  }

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
              category: idea.category ?? ("" as IdeaFormValues["category"]),
            }}
            submitLabel={SUBMIT_LABELS[status]}
            pending={updateIdea.isPending}
            onSubmit={onSubmit}
            onCancelHref="/my-ideas"
            serverErrors={serverErrors}
            requireDirty={status === "PENDING" || status === "APPROVED"}
            notice={
              status === "REJECTED" ? (
                <div className="space-y-3">
                  {idea.rejectionReason ? (
                    <NoticeBox icon="shield">
                      <h2 className="font-serif text-lg font-bold">
                        Reason from the owner
                      </h2>
                      <p className="mt-1 whitespace-pre-wrap text-ink/80">
                        {idea.rejectionReason}
                      </p>
                    </NoticeBox>
                  ) : null}
                  <div className="flex items-center gap-2 border-l-4 border-ink bg-lavender px-4 py-3 text-sm text-ink">
                    Saving sends it back for review.
                  </div>
                </div>
              ) : status === "APPROVED" ? (
                <NoticeBox icon="triangle">
                  Saving your changes sends this idea back for review. It will
                  leave the public feed until the owner approves it again.
                </NoticeBox>
              ) : undefined
            }
          />
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open)
          if (!open) {
            setPendingValues(null)
          }
        }}
        title="Send this idea back for review?"
        description="It will leave the public feed until the owner approves it again. Votes and comments are kept."
        confirmLabel="Save and resubmit"
        pending={updateIdea.isPending}
        onConfirm={() => {
          void onConfirm()
        }}
      />
    </div>
  )
}

export default EditIdeaPage
