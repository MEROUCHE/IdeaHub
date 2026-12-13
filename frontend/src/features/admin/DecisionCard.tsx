import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowUpRight } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link } from "react-router"
import { toast } from "sonner"
import { ApiError } from "@/api/client"
import ConfirmDialog from "@/components/ConfirmDialog"
import FormField from "@/components/FormField"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useIdeaDecision } from "@/features/admin/useIdeaDecision"
import type { ViewerId } from "@/features/ideas/keys"
import type { IdeaDetail } from "@/features/ideas/useIdea"
import { getProblemFieldErrors } from "@/lib/formErrors"
import { STATUSES } from "@/lib/status"
import { z } from "zod"

const rejectSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Enter a reason.")
    .max(500, "Reason must be at most 500 characters."),
})

type RejectValues = z.infer<typeof rejectSchema>

interface DecisionCardProps {
  idea: IdeaDetail
  viewerId: ViewerId
}

function DecisionCard({ idea, viewerId }: DecisionCardProps) {
  const decision = useIdeaDecision(viewerId)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    setError,
    reset,
    formState: { errors },
  } = useForm<RejectValues>({
    resolver: zodResolver(rejectSchema),
    mode: "onChange",
    defaultValues: { reason: "" },
  })

  const reason = watch("reason") ?? ""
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
          setError("reason", { type: "server", message: fieldErrors.reason })
        } else {
          toast.error(message)
        }
      }
      return false
    }
  }

  const onReject = async (values: RejectValues) => {
    const saved = await runDecision("reject", values.reason)
    if (saved) {
      setRejectOpen(false)
      reset({ reason: "" })
    }
  }

  return (
    <section className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
      <h2 className="font-serif text-2xl font-bold text-ink">Decision</h2>

      {status === "PENDING" ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            type="button"
            disabled={pending}
            onClick={() => {
              void runDecision("approve")
            }}
            className="h-10 border border-ink bg-ink text-cream hover:bg-ink/85"
          >
            Approve
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => setRejectOpen(true)}
            className="h-10 border-red-600 bg-white text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            Reject
          </Button>
        </div>
      ) : status === "APPROVED" ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => {
              void runDecision(idea.isFeatured ? "unpin" : "pin")
            }}
            className="h-10 border-ink bg-white text-ink hover:bg-lavender"
          >
            {idea.isFeatured ? "Unpin" : "Pin to top"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => setArchiveOpen(true)}
            className="h-10 border-red-600 bg-white text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            Archive
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-ink/70">
          No actions are available for{" "}
          {status ? STATUSES[status].label : ""} ideas.
        </p>
      )}

      <div className="mt-5">
        <Link
          to={`/ideas/${ideaId}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-brand underline underline-offset-2"
        >
          Open public page
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <ConfirmDialog
        open={rejectOpen}
        onOpenChange={(open) => {
          setRejectOpen(open)
          if (!open) {
            reset({ reason: "" })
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
          counter={{ current: reason.length, max: 500 }}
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
