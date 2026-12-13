import type { FeedApiParams } from "@/features/ideas/feedParams"

export type ViewerId = string

export function viewerIdFromUser(
  user: { id?: number | null } | null | undefined,
): ViewerId {
  return user?.id != null ? String(user.id) : "visitor"
}

export const ideaKeys = {
  list: (viewerId: ViewerId, params: FeedApiParams) =>
    [
      "ideas",
      "list",
      viewerId,
      params.search ?? "",
      params.category ?? "all",
      params.sort,
      params.page,
      params.size,
    ] as const,
}
