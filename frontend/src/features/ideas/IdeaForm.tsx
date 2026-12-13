import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRight, Loader2 } from "lucide-react"
import { useEffect } from "react"
import { Controller, useForm, type Path } from "react-hook-form"
import { Link } from "react-router"
import FormField from "@/components/FormField"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  ideaSchema,
  type IdeaFormValues,
} from "@/features/ideas/ideaSchema"
import { CATEGORIES, CATEGORY_INFO } from "@/lib/categories"

const FIELD_ORDER: readonly Path<IdeaFormValues>[] = [
  "title",
  "category",
  "description",
]

interface IdeaFormProps {
  initialValues?: IdeaFormValues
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
    watch,
    setError,
    formState: { errors, isDirty },
  } = useForm<IdeaFormValues>({
    resolver: zodResolver(ideaSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      title: initialValues?.title ?? "",
      description: initialValues?.description ?? "",
      category: initialValues?.category ?? ("" as IdeaFormValues["category"]),
    },
  })

  useEffect(() => {
    if (!serverErrors) {
      return
    }
    let focused = false
    for (const field of FIELD_ORDER) {
      const message = serverErrors[field]
      if (message) {
        setError(field, { type: "server", message }, { shouldFocus: !focused })
        focused = true
      }
    }
  }, [serverErrors, setError])

  const title = watch("title") ?? ""
  const description = watch("description") ?? ""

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

      <FormField
        label="Idea title"
        htmlFor="idea-title"
        error={errors.title?.message}
        counter={{ current: title.length, max: 120 }}
      >
        <Input
          {...register("title")}
          id="idea-title"
          placeholder="e.g. Organize a monthly coding workshop"
          className="h-11 rounded-[10px]"
          disabled={pending}
        />
      </FormField>

      <FormField
        label="Category"
        htmlFor="idea-category"
        error={errors.category?.message}
      >
        {(helpers) => (
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <Select
                value={field.value ?? ""}
                onValueChange={field.onChange}
                disabled={pending}
              >
                <SelectTrigger
                  id={helpers.id}
                  aria-invalid={helpers["aria-invalid"]}
                  aria-describedby={helpers["aria-describedby"]}
                  onBlur={field.onBlur}
                  className="h-11 w-full rounded-[10px] border-ink bg-white"
                >
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {CATEGORY_INFO[category].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        )}
      </FormField>

      <FormField
        label="Description"
        htmlFor="idea-description"
        error={errors.description?.message}
        counter={{ current: description.length, max: 5000 }}
      >
        <Textarea
          {...register("description")}
          id="idea-description"
          placeholder="What problem are you solving? How would your idea work? Who would benefit?"
          rows={8}
          className="rounded-[10px]"
          disabled={pending}
        />
      </FormField>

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
