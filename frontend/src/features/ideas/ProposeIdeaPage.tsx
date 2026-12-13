import { ArrowLeft, ShieldCheck } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import PageHero from "@/components/PageHero"
import { ApiError } from "@/api/client"
import { PencilPaperIllustration } from "@/components/illustrations"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import IdeaForm from "@/features/ideas/IdeaForm"
import type { IdeaFormValues } from "@/features/ideas/ideaSchema"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useCreateIdea } from "@/features/ideas/useCreateIdea"
import { getProblemFieldErrors } from "@/lib/formErrors"
import { useDocumentTitle } from "@/lib/useDocumentTitle"

const SUBMIT_ERROR_MESSAGE = "Could not submit your idea. Please try again."

function ProposeIdeaPage() {
  useDocumentTitle("Propose an idea - IdeaHub")

  const { user } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const createIdea = useCreateIdea(viewerId)
  const navigate = useNavigate()
  const [serverErrors, setServerErrors] = useState<
    Record<string, string>
  >({})

  const onSubmit = async (values: IdeaFormValues) => {
    setServerErrors({})
    try {
      await createIdea.mutateAsync(values)
      void navigate("/my-ideas")
    } catch (error) {
      const { fieldErrors, message } = getProblemFieldErrors(
        error,
        SUBMIT_ERROR_MESSAGE,
      )
      if (error instanceof ApiError && error.status === 400) {
        if (Object.keys(fieldErrors).length > 0) {
          setServerErrors(fieldErrors)
        } else {
          toast.error(message)
        }
      }
    }
  }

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
          title="Propose an idea"
          subtitle="Great ideas begin with a clear description of the problem."
          tone="lime"
          illustration={<PencilPaperIllustration className="w-32" />}
        />
      </div>

      <div className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
        <IdeaForm
          submitLabel="Submit idea"
          pending={createIdea.isPending}
          onSubmit={onSubmit}
          onCancelHref="/my-ideas"
          serverErrors={serverErrors}
          notice={
            <div className="flex items-center gap-2 border-l-4 border-ink bg-lavender px-4 py-3 text-sm text-ink">
              <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
              <span>
                Every idea is reviewed by the owner before being published.
              </span>
            </div>
          }
        />
      </div>
    </div>
  )
}

export default ProposeIdeaPage
