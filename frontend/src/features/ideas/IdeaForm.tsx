import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRight, Loader2 } from "lucide-react"
import { useEffect } from "react"
import { useForm, type Path } from "react-hook-form"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import IdeaFormFields from "@/features/ideas/IdeaFormFields"
import {
  ideaSchema,
  type IdeaFormValues,
} from "@/features/ideas/ideaSchema"
import { applyOrderedFieldErrors } from "@/lib/formErrors"

const FIELD_ORDER: readonly Path<IdeaFormValues>[] = [
  "title",
  "category",
  "description",
]

interface IdeaFormProps {
  initialValues?: Partial<IdeaFormValues>
  submitLabel: string
  pending: boolean
  onSubmit: (values: IdeaFormValues) => Promise<void> | void
  onCancelHref: string
  serverErrors?: Record<string, string>
  notice?: React.ReactNode
  requireDirty?: boolean
}

function IdeaForm({
  initialValues,
  submitLabel,
  pending,
  onSubmit,
  onCancelHref,
  serverErrors,
  notice,
  requireDirty = false,
}: IdeaFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isDirty },
  } = useForm<IdeaFormValues>({
    resolver: zodResolver(ideaSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      title: initialValues?.title ?? "",
      description: initialValues?.description ?? "",
      category: initialValues?.category,
    },
  })

  useEffect(() => {
    if (!serverErrors) {
      return
    }
    applyOrderedFieldErrors(serverErrors, FIELD_ORDER, setError, {
      focusFirst: true,
    })
  }, [serverErrors, setError])

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        void handleSubmit(async (values) => {
          await onSubmit(values)
        })(event)
      }}
      noValidate
    >
      {notice}

      <IdeaFormFields
        register={register}
        control={control}
        errors={errors}
        pending={pending}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          disabled={pending || (requireDirty && !isDirty)}
          className="h-11 rounded-[10px] border border-ink bg-ink px-5 text-cream hover:bg-ink/85"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          {submitLabel}
          {pending ? null : (
            <ArrowRight className="size-4" aria-hidden="true" />
          )}
        </Button>
        <Button
          asChild
          variant="outline"
          disabled={pending}
          className="h-11 rounded-[10px] border-ink bg-white px-5 text-ink hover:bg-lavender"
        >
          <Link to={onCancelHref}>Cancel</Link>
        </Button>
      </div>
    </form>
  )
}

export default IdeaForm
