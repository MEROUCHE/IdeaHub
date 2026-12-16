import { useState } from "react"
import { Link } from "react-router"
import ConfirmDialog from "@/components/ConfirmDialog"
import { Button } from "@/components/ui/button"
import type { ViewerId } from "@/features/ideas/keys"
import { useWithdrawIdea } from "@/features/my-ideas/useWithdrawIdea"
import type { IdeaStatus } from "@/lib/status"

interface MyIdeaActionsProps {
  ideaId: number
  status: IdeaStatus | undefined
  viewerId: ViewerId
}

function MyIdeaActions({ ideaId, status, viewerId }: MyIdeaActionsProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const withdraw = useWithdrawIdea(viewerId)
  const isApproved = status === "APPROVED"

  const confirmWithdraw = async () => {
    if (!status) {
      return
    }
    try {
      await withdraw.mutateAsync({ ideaId, status })
      setConfirmOpen(false)
    } catch {
      setConfirmOpen(true)
    }
  }

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-4">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-10 border-ink bg-white text-ink hover:bg-lavender"
        >
          <Link to={`/ideas/${ideaId}`}>View</Link>
        </Button>

        {status === "PENDING" ? (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-10 border-ink bg-white text-ink hover:bg-lavender"
          >
            <Link to={`/my-ideas/${ideaId}/edit`}>Edit</Link>
          </Button>
        ) : null}

        {status === "REJECTED" ? (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-10 border-ink bg-white text-ink hover:bg-lavender"
          >
            <Link to={`/my-ideas/${ideaId}/edit`}>Edit and resubmit</Link>
          </Button>
        ) : null}

        {isApproved ? (
          <>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-10 border-ink bg-white text-ink hover:bg-lavender"
            >
              <Link to={`/my-ideas/${ideaId}/edit`}>Edit</Link>
            </Button>
            <span className="text-xs text-ink/70">
              Editing sends it back for review.
            </span>
          </>
        ) : null}

        {status === "PENDING" ||
        status === "REJECTED" ||
        isApproved ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            className="ml-auto min-h-[40px] text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            Withdraw
          </Button>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={isApproved ? "Withdraw this idea?" : "Delete this idea?"}
        description={
          isApproved
            ? "It will leave the public feed and be archived. Votes and comments are kept."
            : "This cannot be undone."
        }
        confirmLabel={isApproved ? "Withdraw idea" : "Delete idea"}
        tone="danger"
        pending={withdraw.isPending}
        onConfirm={() => {
          void confirmWithdraw()
        }}
      />
    </>
  )
}

export default MyIdeaActions
