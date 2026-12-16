import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import AuthorLink from "@/components/AuthorLink"
import Avatar from "@/components/Avatar"
import ConfirmDialog from "@/components/ConfirmDialog"
import { Button } from "@/components/ui/button"
import { invalidateAdminData } from "@/features/admin/keys"
import { useDeleteComment } from "@/features/comments/useDeleteComment"
import type { CommentDto } from "@/features/comments/useComments"
import type { ViewerId } from "@/features/ideas/keys"
import { displayName, formatDate } from "@/lib/format"

interface AdminCommentRowProps {
  comment: CommentDto
  ideaId: number
  viewerId: ViewerId
}

function AdminCommentRow({ comment, ideaId, viewerId }: AdminCommentRowProps) {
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

export default AdminCommentRow
