import { Outlet, useNavigate } from "react-router"
import Footer from "@/components/Footer"
import Header from "@/components/Header"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { useLogout } from "@/features/auth/useLogout"

function AppLayout() {
  const { user, isLoading } = useCurrentUser()
  const logout = useLogout()
  const navigate = useNavigate()

  const handleSignOut = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        void navigate("/")
      },
    })
  }

  return (
    <div className="flex min-h-svh flex-col bg-cream">
      <Header user={user} loading={isLoading} onSignOut={handleSignOut} />
      <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 py-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

export default AppLayout
