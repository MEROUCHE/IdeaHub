import { Loader2 } from "lucide-react"
import { useState } from "react"
import AuthorLink from "@/components/AuthorLink"
import Avatar from "@/components/Avatar"
import ConfirmDialog from "@/components/ConfirmDialog"
import ErrorState from "@/components/ErrorState"
import { Button } from "@/components/ui/button"
import { useDeleteComment } from "@/features/comments/useDeleteComment"
import { useComments, type CommentDto } from "@/features/comments/useComments"
import type { ViewerId } from "@/features/ideas/keys"
import { displayName, formatDate } from "@/lib/format"
import { useQueryClient } from "@tanstack/react-query"
import { invalidateAdminData } from "@/features/admin/keys"

interface AdminReviewCommentsProps {
  ideaId: number
  viewerId: ViewerId
}

function AdminCommentRow({
  comment,
  ideaId,
  viewerId,
}: {
  comment: CommentDto
  ideaId: number
  viewerId: ViewerId
}) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const deleteComment = useDeleteComment(viewerId)
  const queryClient = useQueryClient()
  const name = displayName(comment.author ?? {})

  const onDelete = async () => {
    try {
      await deleteComment.mutateAsync({ ideaId, commentId: comment.id ?? 0 })
      invalidateAdminData(queryClient, viewerId)
      setConfirmOpen(false)
    } catch {
      setConfirmOpen(false)
    }
  }

  return (
    <li className="flex gap-3 py-4">
      <Avatar name={name} avatarUrl={comment.author?.avatarUrl} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <AuthorLink
            authorId={comment.author?.id}
            name={name}
            className="text-sm font-medium"
          />
          <span aria-hidden="true">•</span>
          <span className="text-sm text-ink/70">
            {formatDate(comment.createdAt ?? "")}
          </span>
        </div>
        <p className="mt-1 whitespace-pre-wrap text-ink/85">
          {comment.content ?? ""}
        </p>
        <div className="mt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            className="min-h-[40px] text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            Delete
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this comment?"
        description="This comment will be permanently removed."
        confirmLabel="Delete"
        tone="danger"
        pending={deleteComment.isPending}
        onConfirm={() => {
          void onDelete()
        }}
      />
    </li>
  )
}

function AdminReviewComments({ ideaId, viewerId }: AdminReviewCommentsProps) {
  const commentsQuery = useComments(viewerId, ideaId)
  const comments =
    commentsQuery.data?.pages.flatMap((page) => page.content ?? []) ?? []

  return (
    <section className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
      <h2 className="font-serif text-2xl font-bold text-ink">Comments</h2>

      {commentsQuery.isPending ? (
        <div aria-hidden="true" className="mt-4 space-y-4 motion-safe:animate-pulse">
          {[0, 1].map((row) => (
            <div key={row} className="flex gap-3">
              <div className="size-7 shrink-0 rounded-full bg-ink/10" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 rounded bg-ink/10" />
                <div className="h-4 w-2/3 rounded bg-ink/10" />
              </div>
            </div>
          ))}
        </div>
      ) : commentsQuery.isError ? (
        <div className="mt-4">
          <ErrorState onRetry={() => void commentsQuery.refetch()} />
        </div>
      ) : comments.length === 0 ? (
        <p className="mt-4 text-ink/70">No comments on this idea.</p>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-ink/10">
            {comments.map((comment, index) => (
              <AdminCommentRow
                key={comment.id ?? index}
                comment={comment}
                ideaId={ideaId}
                viewerId={viewerId}
              />
            ))}
          </ul>
          {commentsQuery.hasNextPage ? (
            <Button
              type="button"
              variant="outline"
              disabled={commentsQuery.isFetchingNextPage}
              onClick={() => void commentsQuery.fetchNextPage()}
              className="mt-4 h-11 w-full border-ink bg-white text-ink hover:bg-lavender"
            >
              {commentsQuery.isFetchingNextPage ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Loading…
                </>
              ) : (
                "Load more comments"
              )}
            </Button>
          ) : null}
        </>
      )}
    </section>
  )
}

export default AdminReviewComments
