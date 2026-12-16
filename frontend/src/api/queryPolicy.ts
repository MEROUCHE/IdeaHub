import { ApiError } from "@/api/client"

function isClientApiError(error: unknown): boolean {
  return (
    error instanceof ApiError && error.status >= 400 && error.status < 500
  )
}

export function shouldRetryQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (isClientApiError(error)) {
    return false
  }
  return failureCount < 3
}
