import { useQuery } from "@tanstack/react-query"
import { ApiError, get } from "@/api/client"
import type { components } from "@/api/schema"
import {
  adminKeys,
  type AdminCommentsListParams,
} from "@/features/admin/keys"
import type { ViewerId } from "@/features/ideas/keys"

export type AdminCommentDto = components["schemas"]["AdminCommentDto"]
export type AdminCommentsPage =
  components["schemas"]["PageResponseAdminCommentDto"]

export function useAdminComments(
  viewerId: ViewerId,
  params: AdminCommentsListParams,
) {
  return useQuery<AdminCommentsPage>({
    queryKey: adminKeys.comments(viewerId, params),
    queryFn: () =>
      get<AdminCommentsPage>(
        `/admin/comments?page=${params.page}&size=${params.size}`,
      ),
    retry: (failureCount, error) => {
      if (
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500
      ) {
        return false
      }
      return failureCount < 3
    },
  })
}
