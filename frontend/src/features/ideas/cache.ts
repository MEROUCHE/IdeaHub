import type { QueryClient, QueryKey } from "@tanstack/react-query"
import type { IdeaSummary } from "@/components/IdeaCard"
import { ideaKeys } from "@/features/ideas/keys"
import type { IdeaPage } from "@/features/ideas/useIdeasFeed"

export type IdeaCacheSnapshot = ReadonlyArray<readonly [QueryKey, unknown]>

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
  queryClient.setQueriesData<unknown>(
    { queryKey: ideaKeys.root },
    (data: unknown) => {
      if (isIdeaPage(data)) {
        let changed = false
        const content = (data.content ?? []).map((idea) => {
          if (idea.id === ideaId) {
            changed = true
            return updater(idea)
          }
          return idea
        })
        return changed ? { ...data, content } : data
      }
      return isIdeaSummary(data) && data.id === ideaId ? updater(data) : data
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
