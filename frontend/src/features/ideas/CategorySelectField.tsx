import { Controller, type Control } from "react-hook-form"
import FormField from "@/components/FormField"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { IdeaFormValues } from "@/features/ideas/ideaSchema"
import { CATEGORIES, CATEGORY_INFO } from "@/lib/categories"

interface CategorySelectFieldProps {
  control: Control<IdeaFormValues>
  error?: string
  pending: boolean
}

function CategorySelectField({
  control,
  error,
  pending,
}: CategorySelectFieldProps) {
  return (
    <FormField label="Category" htmlFor="idea-category" error={error}>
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
  )
}

export default CategorySelectField
