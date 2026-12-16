import {
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form"
import FormField from "@/components/FormField"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import CategorySelectField from "@/features/ideas/CategorySelectField"
import type { IdeaFormValues } from "@/features/ideas/ideaSchema"
import {
  IDEA_DESCRIPTION_MAX_LENGTH,
  IDEA_TITLE_MAX_LENGTH,
} from "@/lib/fieldLimits"

interface IdeaFormFieldsProps {
  register: UseFormRegister<IdeaFormValues>
  control: Control<IdeaFormValues>
  errors: FieldErrors<IdeaFormValues>
  pending: boolean
}

function IdeaFormFields({
  register,
  control,
  errors,
  pending,
}: IdeaFormFieldsProps) {
  const title = useWatch({ control, name: "title" }) ?? ""
  const description = useWatch({ control, name: "description" }) ?? ""

  return (
    <>
      <FormField
        label="Idea title"
        htmlFor="idea-title"
        error={errors.title?.message}
        counter={{ current: title.length, max: IDEA_TITLE_MAX_LENGTH }}
      >
        <Input
          {...register("title")}
          id="idea-title"
          placeholder="e.g. Organize a monthly coding workshop"
          className="h-11 rounded-[10px]"
          disabled={pending}
        />
      </FormField>

      <CategorySelectField
        control={control}
        error={errors.category?.message}
        pending={pending}
      />

      <FormField
        label="Description"
        htmlFor="idea-description"
        error={errors.description?.message}
        counter={{
          current: description.length,
          max: IDEA_DESCRIPTION_MAX_LENGTH,
        }}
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
    </>
  )
}

export default IdeaFormFields
