import { Outlet } from "react-router"
import Footer from "@/components/Footer"
import Header from "@/components/Header"
import { useCurrentUser } from "@/features/auth/useCurrentUser"

function AppLayout() {
  const { user } = useCurrentUser()

  return (
    <div className="flex min-h-svh flex-col bg-cream">
      <Header user={user} onSignOut={() => undefined} />
      <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 py-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

export default AppLayout
