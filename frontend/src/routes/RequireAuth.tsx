import { Navigate, Outlet, useLocation } from "react-router"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import GuardLoading from "@/routes/GuardLoading"

function RequireAuth() {
  const { user, isLoading } = useCurrentUser()
  const location = useLocation()

  if (isLoading) {
    return <GuardLoading />
  }

  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/login?next=${next}`} replace />
  }

  return <Outlet />
}

export default RequireAuth
