import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import FormField from "@/components/FormField"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { commentFieldErrors } from "@/features/comments/mutationErrors"
import { commentSchema, type CommentValues } from "@/features/comments/schemas"
import { useEditComment } from "@/features/comments/useEditComment"
import type { CommentDto } from "@/features/comments/useComments"
import type { ViewerId } from "@/features/ideas/keys"
import { COMMENT_MAX_LENGTH } from "@/lib/fieldLimits"

interface CommentEditFormProps {
  comment: CommentDto
  ideaId: number
  viewerId: ViewerId
  onDone: () => void
  onCancel: () => void
}

function CommentEditForm({
  comment,
  ideaId,
  viewerId,
  onDone,
  onCancel,
}: CommentEditFormProps) {
  const editComment = useEditComment(viewerId)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors },
  } = useForm<CommentValues>({
    resolver: zodResolver(commentSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { content: comment.content ?? "" },
  })

  const content = useWatch({ control, name: "content" }) ?? ""

  const onSave = async (values: CommentValues) => {
    try {
      await editComment.mutateAsync({
        ideaId,
        commentId: comment.id ?? 0,
        content: values.content,
      })
      onDone()
    } catch (error) {
      const fieldErrors = commentFieldErrors(error)
      if (fieldErrors.content) {
        setError("content", { type: "server", message: fieldErrors.content })
      }
    }
  }

  return (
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
        counter={{ current: content.length, max: COMMENT_MAX_LENGTH }}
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
            onCancel()
          }}
          className="border-ink bg-white text-ink hover:bg-lavender"
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}

export default CommentEditForm
