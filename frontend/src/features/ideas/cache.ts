import type { QueryClient, QueryKey } from "@tanstack/react-query"
import type { IdeaSummary } from "@/components/IdeaCard"
import { ideaKeys } from "@/features/ideas/keys"
import type { IdeaPage } from "@/features/ideas/useIdeasFeed"

export type IdeaCacheSnapshot = ReadonlyArray<readonly [QueryKey, unknown]>

export function updateIdeaInCaches(
  queryClient: QueryClient,
  ideaId: number,
  updater: (idea: IdeaSummary) => IdeaSummary,
) {
  queryClient.setQueriesData<unknown>(
    { queryKey: ideaKeys.root },
    (data: unknown) => {
      if (!data || typeof data !== "object") {
        return data
      }
      if (Array.isArray((data as IdeaPage).content)) {
        const page = data as IdeaPage
        let changed = false
        const content = (page.content ?? []).map((idea) => {
          if (idea.id === ideaId) {
            changed = true
            return updater(idea)
          }
          return idea
        })
        return changed ? { ...page, content } : data
      }
      const detail = data as IdeaSummary
      return detail.id === ideaId ? updater(detail) : data
    },
  )
}

export function snapshotIdeaCaches(
  queryClient: QueryClient,
): IdeaCacheSnapshot {
  return queryClient.getQueriesData({ queryKey: ideaKeys.root })
}

export function restoreIdeaCaches(
  queryClient: QueryClient,
  snapshot: IdeaCacheSnapshot,
) {
  for (const [queryKey, data] of snapshot) {
    queryClient.setQueryData(queryKey, data)
  }
}
