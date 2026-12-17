import { useState } from "react"
import AuthorLink from "@/components/AuthorLink"
import Avatar from "@/components/Avatar"
import ConfirmDialog from "@/components/ConfirmDialog"
import { Button } from "@/components/ui/button"
import CommentEditForm from "@/features/comments/CommentEditForm"
import { useDeleteComment } from "@/features/comments/useDeleteComment"
import type { CommentDto } from "@/features/comments/useComments"
import type { ViewerId } from "@/features/ideas/keys"
import { displayName, formatDate } from "@/lib/format"

interface CommentItemProps {
  comment: CommentDto
  ideaId: number
  viewerId: ViewerId
  currentUserId: number | null
  isAdmin: boolean
  riseIndex?: number
}

function CommentItem({
  comment,
  ideaId,
  viewerId,
  currentUserId,
  isAdmin,
  riseIndex,
}: CommentItemProps) {
  const [editing, setEditing] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const deleteComment = useDeleteComment(viewerId)

  const name = displayName(comment.author ?? {})
  const isOwner =
    currentUserId != null &&
    comment.author?.id != null &&
    currentUserId === comment.author.id
  const canEdit = isOwner
  const canDelete = isOwner || isAdmin
  const edited =
    comment.updatedAt != null &&
    comment.createdAt != null &&
    comment.updatedAt !== comment.createdAt

  const onDelete = async () => {
    try {
      await deleteComment.mutateAsync({
        ideaId,
        commentId: comment.id ?? 0,
      })
      setConfirmDeleteOpen(false)
    } catch {
      setConfirmDeleteOpen(false)
    }
  }

  return (
    <li
      data-flip-id={comment.id ?? ""}
      className="motion-rise-in flex gap-3 py-4"
      style={
        riseIndex != null && riseIndex < 6
          ? { animationDelay: `${riseIndex * 30}ms` }
          : undefined
      }
    >
      <Avatar
        name={name}
        avatarUrl={comment.author?.avatarUrl}
        size="sm"
      />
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
          {edited ? (
            <span className="rounded-full bg-lavender px-2 py-0.5 font-mono text-[11px] text-ink">
              Edited
            </span>
          ) : null}
        </div>

        {editing ? (
          <CommentEditForm
            comment={comment}
            ideaId={ideaId}
            viewerId={viewerId}
            onDone={() => setEditing(false)}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <>
            <p className="mt-1 whitespace-pre-wrap text-ink/85">
              {comment.content ?? ""}
            </p>
            {canEdit || canDelete ? (
              <div className="mt-2 flex gap-2">
                {canEdit ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditing(true)}
                    className="min-h-[40px] text-ink hover:bg-lavender"
                  >
                    Edit
                  </Button>
                ) : null}
                {canDelete ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="min-h-[40px] text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    Delete
                  </Button>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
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

export default CommentItem
