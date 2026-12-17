import type { IdeaSummary } from "@/components/IdeaCard"

export function compareIdeasPopular(a: IdeaSummary, b: IdeaSummary): number {
  return (
    Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)) ||
    (b.voteCount ?? 0) - (a.voteCount ?? 0) ||
    (Date.parse(b.publishedAt ?? "") || 0) -
      (Date.parse(a.publishedAt ?? "") || 0) ||
    (b.id ?? 0) - (a.id ?? 0)
  )
}

export function sortIdeasPopular(
  items: readonly IdeaSummary[],
): IdeaSummary[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort(
      (left, right) =>
        compareIdeasPopular(left.item, right.item) || left.index - right.index,
    )
    .map(({ item }) => item)
}
