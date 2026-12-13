import type { HeaderUser } from "@/components/UserMenu"

export function useCurrentUser(): { user: HeaderUser | null } {
  return { user: null }
}
