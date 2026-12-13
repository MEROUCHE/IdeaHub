import type { QueryClient } from "@tanstack/react-query"
import { ideaKeys, type ViewerId } from "@/features/ideas/keys"
import { myIdeasKeys } from "@/features/my-ideas/keys"
import type { IdeaStatus } from "@/lib/status"

export type AdminStatusFilter = IdeaStatus | "ALL"

export interface AdminIdeasListParams {
  status: AdminStatusFilter
  search?: string
  page: number
  size: number
}

export interface AdminCommentsListParams {
  page: number
  size: number
}

export const adminKeys = {
  all: (viewerId: ViewerId) => ["admin", viewerId] as const,
  stats: (viewerId: ViewerId) => ["admin", viewerId, "stats"] as const,
  ideas: (viewerId: ViewerId, params: AdminIdeasListParams) =>
    [
      "admin",
      viewerId,
      "ideas",
      params.status,
      params.search ?? "",
      params.page,
      params.size,
    ] as const,
  comments: (viewerId: ViewerId, params: AdminCommentsListParams) =>
    ["admin", viewerId, "comments", params.page, params.size] as const,
}

export function invalidateAdminData(
  queryClient: QueryClient,
  viewerId: ViewerId,
) {
  void queryClient.invalidateQueries({ queryKey: adminKeys.all(viewerId) })
  void queryClient.invalidateQueries({ queryKey: ideaKeys.root })
  void queryClient.invalidateQueries({
    queryKey: myIdeasKeys.all(viewerId),
  })
}
