import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import AuthorLink from "@/components/AuthorLink"
import Avatar from "@/components/Avatar"
import ConfirmDialog from "@/components/ConfirmDialog"
import FormField from "@/components/FormField"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { commentFieldErrors } from "@/features/comments/mutationErrors"
import { commentSchema, type CommentValues } from "@/features/comments/schemas"
import { useDeleteComment } from "@/features/comments/useDeleteComment"
import { useEditComment } from "@/features/comments/useEditComment"
import type { CommentDto } from "@/features/comments/useComments"
import type { ViewerId } from "@/features/ideas/keys"
import { displayName, formatDate } from "@/lib/format"

interface CommentItemProps {
  comment: CommentDto
  ideaId: number
  viewerId: ViewerId
  currentUserId: number | null
  isAdmin: boolean
}

function CommentItem({
  comment,
  ideaId,
  viewerId,
  currentUserId,
  isAdmin,
}: CommentItemProps) {
  const [editing, setEditing] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const editComment = useEditComment(viewerId)
  const deleteComment = useDeleteComment(viewerId)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors },
  } = useForm<CommentValues>({
    resolver: zodResolver(commentSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { content: comment.content ?? "" },
  })

  const content = watch("content") ?? ""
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

  const onSave = async (values: CommentValues) => {
    try {
      await editComment.mutateAsync({
        ideaId,
        commentId: comment.id ?? 0,
        content: values.content,
      })
      setEditing(false)
    } catch (error) {
      const fieldErrors = commentFieldErrors(error)
      if (fieldErrors.content) {
        setError("content", { type: "server", message: fieldErrors.content })
      }
    }
  }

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
    <li className="flex gap-3 py-4">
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
          <form
            className="mt-2 space-y-3"
            onSubmit={(event) => {
              void handleSubmit(onSave)(event)
            }}
            noValidate
          >
            <FormField
              label="Edit comment"
              htmlFor={`comment-${comment.id ?? 0}`}
              error={errors.content?.message}
              counter={{ current: content.length, max: 1000 }}
            >
              <Textarea
                {...register("content")}
                rows={3}
                autoFocus
                disabled={editComment.isPending}
              />
            </FormField>
            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={editComment.isPending}
                className="border border-ink bg-ink text-cream hover:bg-ink/85"
              >
                Save
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={editComment.isPending}
                onClick={() => {
                  reset({ content: comment.content ?? "" })
                  setEditing(false)
                }}
                className="border-ink bg-white text-ink hover:bg-lavender"
              >
                Cancel
              </Button>
            </div>
          </form>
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
