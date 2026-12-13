import { ShieldAlert } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import CategoryTag from "@/components/CategoryTag"
import ConfirmDialog from "@/components/ConfirmDialog"
import StatusBadge from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import type { ViewerId } from "@/features/ideas/keys"
import type { MyIdeaSummary } from "@/features/my-ideas/useMyIdeas"
import { useWithdrawIdea } from "@/features/my-ideas/useWithdrawIdea"
import { formatDate } from "@/lib/format"

interface MyIdeaCardProps {
  idea: MyIdeaSummary
  viewerId: ViewerId
}

function MyIdeaCard({ idea, viewerId }: MyIdeaCardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const withdraw = useWithdrawIdea(viewerId)

  const ideaId = idea.id ?? 0
  const status = idea.status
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

  const metaParts = [
    `Submitted ${formatDate(idea.createdAt ?? "")}`,
    ...(idea.publishedAt
      ? [`Published ${formatDate(idea.publishedAt)}`]
      : []),
    `${idea.voteCount ?? 0} ${idea.voteCount === 1 ? "vote" : "votes"}`,
    `${idea.commentCount ?? 0} ${idea.commentCount === 1 ? "comment" : "comments"}`,
  ]

  return (
    <article className="rounded-[14px] border border-ink bg-card p-5 shadow-hard sm:p-6">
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
        <div className="mt-4 flex gap-3 rounded-[10px] border border-ink bg-cream p-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ink bg-peach text-ink">
            <ShieldAlert className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-serif text-lg font-bold text-ink">
              Reason from the owner
            </h3>
            <p className="mt-1 text-sm whitespace-pre-wrap text-ink/80">
              {idea.rejectionReason}
            </p>
          </div>
        </div>
      ) : null}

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
    </article>
  )
}

export default MyIdeaCard
