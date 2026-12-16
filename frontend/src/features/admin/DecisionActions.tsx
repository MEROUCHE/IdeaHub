import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { STATUSES, type IdeaStatus } from "@/lib/status"

interface DecisionActionsProps {
  ideaId: number
  status?: IdeaStatus
  isFeatured: boolean
  pending: boolean
  onApprove: () => void
  onPinToggle: () => void
  onRejectClick: () => void
  onArchiveClick: () => void
}

function DecisionActions({
  ideaId,
  status,
  isFeatured,
  pending,
  onApprove,
  onPinToggle,
  onRejectClick,
  onArchiveClick,
}: DecisionActionsProps) {
  return (
    <>
      {status === "PENDING" ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            type="button"
            disabled={pending}
            onClick={onApprove}
            className="h-10 border border-ink bg-ink text-cream hover:bg-ink/85"
          >
            Approve
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onRejectClick}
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
            onClick={onPinToggle}
            className="h-10 border-ink bg-white text-ink hover:bg-lavender"
          >
            {isFeatured ? "Unpin" : "Pin to top"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onArchiveClick}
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
    </>
  )
}

export default DecisionActions
