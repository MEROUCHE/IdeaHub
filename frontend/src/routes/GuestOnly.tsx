import { Navigate, Outlet, useSearchParams } from "react-router"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { safeNext } from "@/lib/safeNext"
import GuardLoading from "@/routes/GuardLoading"

function GuestOnly() {
  const { user, isLoading } = useCurrentUser()
  const [searchParams] = useSearchParams()

  if (isLoading) {
    return <GuardLoading />
  }

  if (user) {
    return <Navigate to={safeNext(searchParams.get("next"))} replace />
  }

  return <Outlet />
}

export default GuestOnly
