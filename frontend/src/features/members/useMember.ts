import { useQuery } from "@tanstack/react-query"
import { ApiError, get } from "@/api/client"
import type { components } from "@/api/schema"
import type { ViewerId } from "@/features/ideas/keys"
import { memberKeys } from "@/features/members/keys"

export type PublicProfileDto = components["schemas"]["PublicProfileDto"]

export function useMember(viewerId: ViewerId, memberId: number) {
  return useQuery<PublicProfileDto>({
    queryKey: memberKeys.detail(viewerId, memberId),
    queryFn: () => get<PublicProfileDto>(`/users/${memberId}`),
    enabled: Number.isFinite(memberId) && memberId > 0,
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

export function isMemberNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}
