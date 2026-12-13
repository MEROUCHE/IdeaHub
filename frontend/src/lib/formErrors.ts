import { ApiError } from "@/api/client"

export interface ProblemFieldErrors {
  fieldErrors: Record<string, string>
  message: string
}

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
