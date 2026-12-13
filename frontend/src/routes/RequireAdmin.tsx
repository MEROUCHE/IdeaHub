import { Navigate, Outlet, useLocation } from "react-router"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import GuardLoading from "@/routes/GuardLoading"
import NotFoundPage from "@/routes/NotFoundPage"

function RequireAdmin() {
  const { user, isLoading } = useCurrentUser()
  const location = useLocation()

  if (isLoading) {
    return <GuardLoading />
  }

  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/login?next=${next}`} replace />
  }

  if (user.role !== "ADMIN") {
    return <NotFoundPage />
  }

  return <Outlet />
}

export default RequireAdmin
