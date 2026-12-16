import { useQuery } from "@tanstack/react-query"
import { get } from "@/api/client"
import { shouldRetryQuery } from "@/api/queryPolicy"
import type { components } from "@/api/schema"
import type { ViewerId } from "@/features/ideas/keys"
import { profileKeys } from "@/features/profile/keys"

export type ProfileDto = components["schemas"]["ProfileDto"]

export function useProfile(viewerId: ViewerId) {
  return useQuery<ProfileDto>({
    queryKey: profileKeys.me(viewerId),
    queryFn: () => get<ProfileDto>("/profile"),
    retry: shouldRetryQuery,
  })
}
