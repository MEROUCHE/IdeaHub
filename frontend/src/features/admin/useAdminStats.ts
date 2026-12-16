import { useQuery } from "@tanstack/react-query"
import { get } from "@/api/client"
import { shouldRetryQuery } from "@/api/queryPolicy"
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
    retry: shouldRetryQuery,
  })
}
