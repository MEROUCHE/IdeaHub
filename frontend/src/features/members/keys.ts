import type { ViewerId } from "@/features/ideas/keys"

export const memberKeys = {
  root: ["members"] as const,
  detail: (viewerId: ViewerId, memberId: number) =>
    ["members", viewerId, memberId] as const,
}
