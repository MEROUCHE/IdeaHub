import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import FormField from "@/components/FormField"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { commentFieldErrors } from "@/features/comments/mutationErrors"
import { commentSchema, type CommentValues } from "@/features/comments/schemas"
import { useAddComment } from "@/features/comments/useAddComment"
import type { ViewerId } from "@/features/ideas/keys"
import { COMMENT_MAX_LENGTH } from "@/lib/fieldLimits"

interface AddCommentFormProps {
  ideaId: number
  viewerId: ViewerId
}

function AddCommentForm({ ideaId, viewerId }: AddCommentFormProps) {
  const addComment = useAddComment(viewerId)
  const [announcement, setAnnouncement] = useState("")

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    control,
    formState: { errors },
  } = useForm<CommentValues>({
    resolver: zodResolver(commentSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { content: "" },
  })

  const content = useWatch({ control, name: "content" }) ?? ""
  const pending = addComment.isPending

  const onSubmit = async (values: CommentValues) => {
    try {
      await addComment.mutateAsync({ ideaId, content: values.content })
      reset({ content: "" })
      setAnnouncement("Comment posted.")
      setFocus("content")
    } catch (error) {
      const fieldErrors = commentFieldErrors(error)
      if (fieldErrors.content) {
        setError("content", { type: "server", message: fieldErrors.content })
        setFocus("content")
      }
    }
  }

  return (
    <div>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          void handleSubmit(onSubmit)(event)
        }}
        noValidate
      >
        <FormField
          label="Add a comment"
          htmlFor="new-comment"
          error={errors.content?.message}
          counter={{ current: content.length, max: COMMENT_MAX_LENGTH }}
        >
          <Textarea
            {...register("content")}
            placeholder="Share your thoughts"
            rows={3}
            disabled={pending}
          />
        </FormField>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={pending}
            className="border border-ink bg-ink text-cream hover:bg-ink/85"
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Post comment
          </Button>
        </div>
      </form>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}

export default AddCommentForm
