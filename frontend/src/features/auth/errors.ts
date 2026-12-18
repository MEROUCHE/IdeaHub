import { ApiError } from "@/api/client"

export interface AuthFieldErrorResult {
  fieldErrors: Record<string, string>
  message: string
}

const FALLBACK_MESSAGE = "Something went wrong. Please try again."

export const TOO_MANY_ATTEMPTS_MESSAGE =
  "Too many attempts. Please wait a few minutes and try again."

export function getAuthFieldErrors(error: unknown): AuthFieldErrorResult {
  if (!(error instanceof ApiError)) {
    return { fieldErrors: {}, message: FALLBACK_MESSAGE }
  }

  const fieldErrors: Record<string, string> = { ...(error.errors ?? {}) }

  if (error.status === 409) {
    const detail = error.detail.toLowerCase()
    if (detail.includes("username")) {
      fieldErrors.username ??= error.detail
    } else if (detail.includes("email")) {
      fieldErrors.email ??= error.detail
    }
  }

  return {
    fieldErrors,
    message: error.detail || error.title || FALLBACK_MESSAGE,
  }
}
