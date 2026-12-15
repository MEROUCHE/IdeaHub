import type { FeedApiParams } from "@/features/ideas/feedParams"

export type ViewerId = string

export function viewerIdFromUser(
  user: { id?: number | null } | null | undefined,
): ViewerId {
  return user?.id != null ? String(user.id) : "visitor"
}

export const ideaKeys = {
  root: ["ideas"] as const,
  detail: (viewerId: ViewerId, ideaId: number) =>
    ["ideas", "detail", viewerId, ideaId] as const,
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
      params.authorId ?? "all",
    ] as const,
}
