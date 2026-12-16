import { ApiError } from "@/api/client"

export interface ProblemFieldErrors {
  fieldErrors: Record<string, string>
  message: string
}

export interface OrderedFieldError<T extends string> {
  field: T
  message: string
}

interface ServerErrorOptions {
  shouldFocus: boolean
}

export type ServerErrorSetter<TField extends string> = (
  field: TField,
  error: { type: "server"; message: string },
  options?: ServerErrorOptions,
) => void

export function getProblemFieldErrors(
  error: unknown,
  fallbackMessage: string,
): ProblemFieldErrors {
  if (!(error instanceof ApiError)) {
    return { fieldErrors: {}, message: fallbackMessage }
  }

  return {
    fieldErrors: { ...(error.errors ?? {}) },
    message: error.detail || error.title || fallbackMessage,
  }
}

export function orderedFieldErrors<T extends string>(
  fieldErrors: Record<string, string>,
  fieldOrder: readonly T[],
): OrderedFieldError<T>[] {
  const ordered: OrderedFieldError<T>[] = []
  for (const field of fieldOrder) {
    const message = fieldErrors[field]
    if (message) {
      ordered.push({ field, message })
    }
  }
  return ordered
}

export function applyOrderedFieldErrors<TField extends string>(
  fieldErrors: Record<string, string>,
  fieldOrder: readonly TField[],
  setError: ServerErrorSetter<TField>,
  options: { focusFirst?: boolean } = {},
): OrderedFieldError<TField>[] {
  const ordered = orderedFieldErrors(fieldErrors, fieldOrder)
  ordered.forEach(({ field, message }, index) => {
    setError(
      field,
      { type: "server", message },
      { shouldFocus: options.focusFirst === true && index === 0 },
    )
  })
  return ordered
}
