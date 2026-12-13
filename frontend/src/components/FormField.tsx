import { CircleAlert } from "lucide-react"
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export interface FormFieldHelpers {
  id: string
  "aria-invalid": boolean
  "aria-describedby": string | undefined
}

interface FormFieldProps {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  counter?: { current: number; max: number }
  children: ReactNode | ((helpers: FormFieldHelpers) => ReactNode)
}

function FormField({
  label,
  htmlFor,
  error,
  hint,
  counter,
  children,
}: FormFieldProps) {
  const hintId = `${htmlFor}-hint`
  const errorId = `${htmlFor}-error`
  const counterId = `${htmlFor}-counter`

  const describedByIds = [
    hint ? hintId : undefined,
    error ? errorId : undefined,
    counter ? counterId : undefined,
  ].filter(Boolean)
  const describedBy =
    describedByIds.length > 0 ? describedByIds.join(" ") : undefined

  const helpers: FormFieldHelpers = {
    id: htmlFor,
    "aria-invalid": Boolean(error),
    "aria-describedby": describedBy,
  }

  let control: ReactNode
  if (typeof children === "function") {
    control = children(helpers)
  } else {
    const child = Children.only(children)
    if (isValidElement(child)) {
      const element = child as ReactElement<Record<string, unknown>>
      const existingDescribedBy = element.props["aria-describedby"]
      const mergedDescribedBy = [
        typeof existingDescribedBy === "string" ? existingDescribedBy : undefined,
        describedBy,
      ]
        .filter(Boolean)
        .join(" ")
      control = cloneElement(element, {
        id: element.props["id"] ?? htmlFor,
        "aria-invalid": element.props["aria-invalid"] ?? Boolean(error),
        "aria-describedby": mergedDescribedBy || undefined,
      })
    } else {
      control = children
    }
  }

  const overLimit = counter ? counter.current > counter.max : false

  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="font-bold text-ink">
        {label}
      </Label>
      {control}
      {hint || error || counter ? (
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            {error ? (
              <p
                id={errorId}
                role="alert"
                className="flex items-center gap-1.5 text-sm font-medium text-destructive"
              >
                <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                {error}
              </p>
            ) : null}
            {hint ? (
              <p id={hintId} className="text-sm text-ink/60">
                {hint}
              </p>
            ) : null}
          </div>
          {counter ? (
            <p
              id={counterId}
              className={cn(
                "shrink-0 font-mono text-xs",
                overLimit ? "text-destructive" : "text-ink/50",
              )}
            >
              {counter.current}/{counter.max} characters
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export default FormField
