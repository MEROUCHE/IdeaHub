import { useQuery } from "@tanstack/react-query"
import { ApiError, get } from "@/api/client"
import type { components } from "@/api/schema"
import type { ViewerId } from "@/features/ideas/keys"
import { profileKeys } from "@/features/profile/keys"

export type ProfileDto = components["schemas"]["ProfileDto"]

export function useProfile(viewerId: ViewerId) {
  return useQuery<ProfileDto>({
    queryKey: profileKeys.me(viewerId),
    queryFn: () => get<ProfileDto>("/profile"),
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
