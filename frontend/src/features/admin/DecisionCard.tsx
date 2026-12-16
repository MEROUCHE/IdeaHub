import { useState } from "react"
import { toast } from "sonner"
import { ApiError } from "@/api/client"
import ConfirmDialog from "@/components/ConfirmDialog"
import FormField from "@/components/FormField"
import { Textarea } from "@/components/ui/textarea"
import DecisionActions from "@/features/admin/DecisionActions"
import { useIdeaDecision } from "@/features/admin/useIdeaDecision"
import { useRejectReasonForm } from "@/features/admin/useRejectReasonForm"
import type { ViewerId } from "@/features/ideas/keys"
import type { IdeaDetail } from "@/features/ideas/useIdea"
import { REJECTION_REASON_MAX_LENGTH } from "@/lib/fieldLimits"
import { getProblemFieldErrors } from "@/lib/formErrors"

interface DecisionCardProps {
  idea: IdeaDetail
  viewerId: ViewerId
}

function DecisionCard({ idea, viewerId }: DecisionCardProps) {
  const decision = useIdeaDecision(viewerId)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const { register, handleSubmit, errors, reason, setReasonError, clear } =
    useRejectReasonForm()

  const ideaId = idea.id ?? 0
  const status = idea.status
  const pending = decision.isPending

  const runDecision = async (
    action: Parameters<typeof decision.mutateAsync>[0]["action"],
    reasonValue?: string,
  ) => {
    try {
      await decision.mutateAsync({ ideaId, action, reason: reasonValue })
      return true
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        const { fieldErrors, message } = getProblemFieldErrors(
          error,
          "Something went wrong. Please try again.",
        )
        if (fieldErrors.reason) {
          setReasonError(fieldErrors.reason)
        } else {
          toast.error(message)
        }
      }
      return false
    }
  }

  const onReject = async (values: { reason: string }) => {
    const saved = await runDecision("reject", values.reason)
    if (saved) {
      setRejectOpen(false)
      clear()
    }
  }

  return (
    <section className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
      <h2 className="font-serif text-2xl font-bold text-ink">Decision</h2>

      <DecisionActions
        ideaId={ideaId}
        status={status}
        isFeatured={Boolean(idea.isFeatured)}
        pending={pending}
        onApprove={() => {
          void runDecision("approve")
        }}
        onPinToggle={() => {
          void runDecision(idea.isFeatured ? "unpin" : "pin")
        }}
        onRejectClick={() => setRejectOpen(true)}
        onArchiveClick={() => setArchiveOpen(true)}
      />

      <ConfirmDialog
        open={rejectOpen}
        onOpenChange={(open) => {
          setRejectOpen(open)
          if (!open) {
            clear()
          }
        }}
        title="Reject this idea?"
        description="The author will see the reason you give."
        confirmLabel="Reject idea"
        tone="danger"
        pending={pending}
        confirmDisabled={reason.trim().length === 0}
        onConfirm={() => {
          void handleSubmit(onReject)()
        }}
      >
        <FormField
          label="Reason"
          htmlFor="rejection-reason"
          error={errors.reason?.message}
          counter={{ current: reason.length, max: REJECTION_REASON_MAX_LENGTH }}
        >
          <Textarea
            {...register("reason")}
            id="rejection-reason"
            rows={4}
            placeholder="Explain what needs to change."
            disabled={pending}
          />
        </FormField>
      </ConfirmDialog>

      <ConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title="Archive this idea?"
        description="It will leave the public feed. Votes and comments are kept. This cannot be undone."
        confirmLabel="Archive idea"
        tone="danger"
        pending={pending}
        onConfirm={async () => {
          const done = await runDecision("archive")
          if (done) {
            setArchiveOpen(false)
          }
        }}
      />
    </section>
  )
}

export default DecisionCard
