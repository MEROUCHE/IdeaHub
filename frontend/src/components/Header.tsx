import { ArrowUpRight } from "lucide-react"
import { Link, NavLink } from "react-router"
import UserMenu, { type HeaderUser } from "@/components/UserMenu"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface HeaderProps {
  user: HeaderUser | null
  onSignOut: () => void
  loading?: boolean
}

function pillClassName({ isActive }: { isActive: boolean }) {
  return cn(
    "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium text-ink transition-colors active:translate-y-px",
    isActive ? "bg-ink text-cream" : "hover:bg-lavender",
  )
}

function Header({ user, onSignOut, loading = false }: HeaderProps) {
  return (
    <header className="border-b border-ink bg-card">
      <div className="mx-auto flex w-full max-w-[1040px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
        <Link
          to="/"
          className="flex min-h-[40px] shrink-0 items-center gap-2.5"
        >
          <span className="flex size-9 items-center justify-center rounded-lg border border-ink bg-white p-1">
            <img
              src="/logo.svg"
              alt="CSCC Tech Department"
              className="size-full object-contain"
            />
          </span>
          <span className="flex flex-col">
            <span className="font-serif text-[26px] leading-none font-bold">
              <span className="text-ink">idea</span>
              <span className="text-brand">hub.</span>
            </span>
            <span className="mt-1 hidden font-mono text-[8px] tracking-[0.18em] text-ink min-[640px]:block">
              CSCC TECH DEPARTMENT
            </span>
          </span>
        </Link>

        <nav
          aria-label="Main"
          className="order-3 flex w-full justify-center min-[640px]:order-2 min-[640px]:w-auto min-[640px]:flex-1"
        >
          <div className="flex items-center gap-1 rounded-full border border-ink bg-white p-1">
            <NavLink to="/" end className={pillClassName}>
              Feed
            </NavLink>
            {user ? (
              <NavLink to="/my-ideas" className={pillClassName}>
                My ideas
              </NavLink>
            ) : null}
            {user?.role === "ADMIN" ? (
              <NavLink to="/admin" className={pillClassName}>
                <span
                  className="size-1.5 rotate-45 bg-lime"
                  aria-hidden="true"
                />
                Admin
              </NavLink>
            ) : null}
          </div>
        </nav>

        <div className="order-2 ml-auto flex shrink-0 items-center gap-3 min-[640px]:order-3 min-[640px]:ml-0 sm:gap-4">
          {loading ? (
            <span
              aria-hidden="true"
              className="size-8 rounded-full border border-ink bg-lavender motion-safe:animate-pulse"
            />
          ) : user ? (
            <UserMenu user={user} onSignOut={onSignOut} />
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-ink hover:underline"
              >
                Log in
              </Link>
              <Button
                asChild
                variant="outline"
                className="h-10 rounded-full border-ink bg-white px-4 text-ink hover:bg-lavender"
              >
                <Link to="/join">
                  Join
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export default Header
