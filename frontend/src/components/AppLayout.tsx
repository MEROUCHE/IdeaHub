import { Outlet, useLocation, useNavigate } from "react-router"
import Footer from "@/components/Footer"
import Header from "@/components/Header"
import ScrollToTop from "@/components/ScrollToTop"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { useLogout } from "@/features/auth/useLogout"

function AppLayout() {
  const { user, isLoading } = useCurrentUser()
  const logout = useLogout()
  const navigate = useNavigate()
  const location = useLocation()

  const handleSignOut = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        void navigate("/")
      },
    })
  }

  return (
    <div className="flex min-h-svh flex-col bg-cream">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-[40px] focus:items-center focus:rounded-[10px] focus:border focus:border-ink focus:bg-card focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <ScrollToTop />
      <Header user={user} loading={isLoading} onSignOut={handleSignOut} />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1040px] flex-1 px-4 py-10 outline-none"
      >
        <div key={location.pathname} className="motion-route-in">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default AppLayout
