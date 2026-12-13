import { useQuery } from "@tanstack/react-query"
import { ApiError, get } from "@/api/client"
import type { components } from "@/api/schema"
import type { ViewerId } from "@/features/ideas/keys"
import { adminKeys } from "@/features/admin/keys"

export type AdminStats = components["schemas"]["AdminStatsDto"]

export function useAdminStats(viewerId: ViewerId) {
  return useQuery<AdminStats>({
    queryKey: adminKeys.stats(viewerId),
    queryFn: () => get<AdminStats>("/admin/stats"),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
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
