import type { QueryClient } from "@tanstack/react-query"
interface SessionRouter {
  state: { location: { pathname: string; search: string } }
  navigate: (to: string) => unknown
}
import { toast } from "sonner"
import { ApiError } from "@/api/client"
import { authKeys } from "@/features/auth/keys"
import { router } from "@/routes/router"

const AUTH_PATHS = new Set(["/auth/me", "/auth/login", "/auth/register"])

export const SESSION_EXPIRED_TOAST_ID = "session-expired"
export const FORBIDDEN_TOAST_ID = "forbidden"

export function installSessionHandlers(
  queryClient: QueryClient,
  appRouter: SessionRouter = router,
) {
  function handleError(error: unknown) {
    if (!(error instanceof ApiError)) {
      return
    }

    if (error.status === 401 && !AUTH_PATHS.has(error.path)) {
      queryClient.setQueryData(authKeys.me, null)
      toast.error("Your session has expired. Please log in again.", {
        id: SESSION_EXPIRED_TOAST_ID,
      })
      const current = appRouter.state.location
      if (current.pathname !== "/login") {
        const next = encodeURIComponent(
          `${current.pathname}${current.search}`,
        )
        void appRouter.navigate(`/login?next=${next}`)
      }
      return
    }

    if (error.status === 403) {
      toast.error("You do not have permission to do that.", {
        id: FORBIDDEN_TOAST_ID,
      })
    }
  }

  queryClient.getQueryCache().config.onError = handleError
  queryClient.getMutationCache().config.onError = handleError
}
