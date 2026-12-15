import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { Link } from "react-router"
import { toast } from "sonner"
import AuthorLink from "@/components/AuthorLink"
import Avatar from "@/components/Avatar"
import ConfirmDialog from "@/components/ConfirmDialog"
import StatusBadge from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import { invalidateAdminData } from "@/features/admin/keys"
import type { AdminCommentDto } from "@/features/admin/useAdminComments"
import { useDeleteComment } from "@/features/comments/useDeleteComment"
import type { ViewerId } from "@/features/ideas/keys"
import { displayName, formatDate } from "@/lib/format"

interface RecentCommentRowProps {
  comment: AdminCommentDto
  viewerId: ViewerId
}

function RecentCommentRow({ comment, viewerId }: RecentCommentRowProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const deleteComment = useDeleteComment(viewerId)
  const queryClient = useQueryClient()
  const name = displayName(comment.author ?? {})
  const ideaId = comment.ideaId ?? 0

  const onDelete = async () => {
    try {
      await deleteComment.mutateAsync({
        ideaId,
        commentId: comment.id ?? 0,
      })
      invalidateAdminData(queryClient, viewerId)
      toast.success("Comment deleted.")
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
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <Link
            to={`/admin/ideas/${ideaId}`}
            className="text-sm font-medium text-brand underline underline-offset-2"
          >
            {comment.ideaTitle ?? ""}
          </Link>
          {comment.ideaStatus ? (
            <StatusBadge status={comment.ideaStatus} />
          ) : null}
        </div>
        <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-ink/85">
          {comment.content ?? ""}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setConfirmOpen(true)}
        className="min-h-[40px] shrink-0 text-red-600 hover:bg-red-50 hover:text-red-700"
      >
        Delete
      </Button>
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

export default RecentCommentRow
