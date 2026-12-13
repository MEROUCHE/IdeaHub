import type { ViewerId } from "@/features/ideas/keys"
import type { IdeaStatus } from "@/lib/status"

export interface MyIdeasListParams {
  status?: IdeaStatus
  page: number
  size: number
}

export const myIdeasKeys = {
  all: (viewerId: ViewerId) => ["my-ideas", viewerId] as const,
  list: (viewerId: ViewerId, params: MyIdeasListParams) =>
    [
      "my-ideas",
      viewerId,
      "list",
      params.status ?? "all",
      params.page,
      params.size,
    ] as const,
}
