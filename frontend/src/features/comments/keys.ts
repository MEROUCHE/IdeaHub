import type { ViewerId } from "@/features/ideas/keys"

export const commentKeys = {
  root: ["comments"] as const,
  list: (viewerId: ViewerId, ideaId: number) =>
    ["comments", viewerId, ideaId] as const,
}
