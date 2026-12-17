import { ChevronDown, LogOut } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import Avatar from "@/components/Avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { displayName } from "@/lib/format"

export interface HeaderUser {
  username: string
  fullName?: string | null
  avatarUrl?: string | null
  role: "MEMBER" | "ADMIN"
}

interface UserMenuProps {
  user: HeaderUser
  onSignOut: () => void
}

function UserMenu({ user, onSignOut }: UserMenuProps) {
  const name = displayName(user)
  const [open, setOpen] = useState(false)

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`User menu for ${name}`}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-ink bg-lavender py-1 pr-2.5 pl-1 text-sm font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          <Avatar name={name} avatarUrl={user.avatarUrl} size="sm" eager />
          <span className="hidden min-[640px]:inline">{name}</span>
          <ChevronDown
            className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-48 rounded-xl border border-ink bg-white p-1.5 shadow-hard ring-0"
      >
        <DropdownMenuItem asChild className="rounded-lg px-3 py-2">
          <Link to="/profile">My profile</Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={onSignOut}
          className="justify-between rounded-lg px-3 py-2"
        >
          <span>Sign out</span>
          <LogOut className="size-4" aria-hidden="true" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default UserMenu
