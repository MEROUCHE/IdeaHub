import type { ViewerId } from "@/features/ideas/keys"

export const profileKeys = {
  me: (viewerId: ViewerId) => ["profile", "me", viewerId] as const,
}
