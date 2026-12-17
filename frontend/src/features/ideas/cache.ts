import type { QueryClient, QueryKey } from "@tanstack/react-query"
import type { IdeaSummary } from "@/components/IdeaCard"
import { ideaKeys } from "@/features/ideas/keys"
import { sortIdeasPopular } from "@/features/ideas/ordering"
import type { IdeaPage } from "@/features/ideas/useIdeasFeed"


export type IdeaCacheSnapshot = ReadonlyArray<readonly [QueryKey, unknown]>

export function isPopularFeedListKey(queryKey: QueryKey): boolean {
  return (
    queryKey[0] === "ideas" &&
    queryKey[1] === "list" &&
    queryKey[5] === "popular" &&
    (queryKey[8] === "all" || queryKey[8] === undefined)
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isIdeaPage(data: unknown): data is IdeaPage {
  return isRecord(data) && Array.isArray(data.content)
}

function isIdeaSummary(data: unknown): data is IdeaSummary {
  return isRecord(data) && typeof data.id === "number"
}

export function updateIdeaInCaches(
  queryClient: QueryClient,
  ideaId: number,
  updater: (idea: IdeaSummary) => IdeaSummary,
) {
  const entries = queryClient.getQueriesData<unknown>({
    queryKey: ideaKeys.root,
  })
  for (const [queryKey, data] of entries) {
    if (isIdeaPage(data)) {
      let changed = false
      const mapped = (data.content ?? []).map((idea) => {
        if (idea.id === ideaId) {
          changed = true
          return updater(idea)
        }
        return idea
      })
      if (!changed) {
        continue
      }
      const content = isPopularFeedListKey(queryKey)
        ? sortIdeasPopular(mapped)
        : mapped
      queryClient.setQueryData(queryKey, { ...data, content })
    } else if (isIdeaSummary(data) && data.id === ideaId) {
      queryClient.setQueryData(queryKey, updater(data))
    }
  }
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
