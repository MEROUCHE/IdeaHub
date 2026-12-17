import { QueryClient } from "@tanstack/react-query"
import { describe, expect, it } from "vitest"
import type { IdeaSummary } from "@/components/IdeaCard"
import {
  restoreIdeaCaches,
  snapshotIdeaCaches,
  updateIdeaInCaches,
} from "@/features/ideas/cache"
import { ideaKeys } from "@/features/ideas/keys"
import type { IdeaPage } from "@/features/ideas/useIdeasFeed"

const IDEA_1: IdeaSummary = { id: 1, title: "One", voteCount: 6, hasVoted: false }
const IDEA_2: IdeaSummary = { id: 2, title: "Two", voteCount: 3, hasVoted: false }

const LIST_KEY = ideaKeys.list("visitor", {
  sort: "popular",
  page: 0,
  size: 10,
})
const DETAIL_KEY = ideaKeys.detail("visitor", 1)

function seed(queryClient: QueryClient) {
  const page: IdeaPage = { content: [IDEA_1, IDEA_2], totalPages: 1 }
  queryClient.setQueryData(LIST_KEY, page)
  queryClient.setQueryData(DETAIL_KEY, IDEA_1)
  return page
}

describe("updateIdeaInCaches", () => {
  it("updates the idea in feed pages and in the detail cache", () => {
    const queryClient = new QueryClient()
    seed(queryClient)

    updateIdeaInCaches(queryClient, 1, (idea) => ({
      ...idea,
      hasVoted: true,
      voteCount: 7,
    }))

    const page = queryClient.getQueryData<IdeaPage>(LIST_KEY)
    expect(page?.content?.[0]).toMatchObject({ voteCount: 7, hasVoted: true })
    expect(page?.content?.[1]).toEqual(IDEA_2)
    expect(queryClient.getQueryData<IdeaSummary>(DETAIL_KEY)).toMatchObject({
      voteCount: 7,
      hasVoted: true,
    })
  })

  it("re-sorts a popular list when a vote changes the rank", () => {
    const queryClient = new QueryClient()
    seed(queryClient)

    updateIdeaInCaches(queryClient, 2, (idea) => ({
      ...idea,
      hasVoted: true,
      voteCount: 7,
    }))

    const page = queryClient.getQueryData<IdeaPage>(LIST_KEY)
    expect(page?.content?.map((idea) => idea.id)).toEqual([2, 1])
  })

  it("keeps a pinned idea first when another idea gains votes", () => {
    const queryClient = new QueryClient()
    const pinned: IdeaSummary = {
      id: 3,
      title: "Pinned",
      voteCount: 0,
      isFeatured: true,
    }
    queryClient.setQueryData<IdeaPage>(LIST_KEY, {
      content: [pinned, IDEA_1, IDEA_2],
      totalPages: 1,
    })

    updateIdeaInCaches(queryClient, 1, (idea) => ({
      ...idea,
      voteCount: 99,
    }))

    const page = queryClient.getQueryData<IdeaPage>(LIST_KEY)
    expect(page?.content?.map((idea) => idea.id)).toEqual([3, 1, 2])
  })

  it("re-sorts only popular feed lists, not recent or author lists", () => {
    const queryClient = new QueryClient()
    const recentKey = ideaKeys.list("visitor", {
      sort: "recent",
      page: 0,
      size: 10,
    })
    const authorKey = ideaKeys.list("visitor", {
      sort: "popular",
      page: 0,
      size: 10,
      authorId: 42,
    })
    const otherPageKey = ideaKeys.list("visitor", {
      sort: "popular",
      page: 1,
      size: 10,
    })
    const categoryKey = ideaKeys.list("visitor", {
      sort: "popular",
      page: 0,
      size: 10,
      category: "PROJECT",
    })
    const page: IdeaPage = { content: [IDEA_1, IDEA_2], totalPages: 2 }
    queryClient.setQueryData(recentKey, page)
    queryClient.setQueryData(authorKey, page)
    queryClient.setQueryData(otherPageKey, page)
    queryClient.setQueryData(categoryKey, page)

    updateIdeaInCaches(queryClient, 2, (idea) => ({
      ...idea,
      voteCount: 7,
    }))

    expect(
      queryClient.getQueryData<IdeaPage>(recentKey)?.content?.map((i) => i.id),
    ).toEqual([1, 2])
    expect(
      queryClient.getQueryData<IdeaPage>(authorKey)?.content?.map((i) => i.id),
    ).toEqual([1, 2])
    expect(
      queryClient
        .getQueryData<IdeaPage>(otherPageKey)
        ?.content?.map((i) => i.id),
    ).toEqual([2, 1])
    expect(
      queryClient
        .getQueryData<IdeaPage>(categoryKey)
        ?.content?.map((i) => i.id),
    ).toEqual([2, 1])
  })

  it("restores the snapshot taken before the update", () => {
    const queryClient = new QueryClient()
    const page = seed(queryClient)
    const snapshot = snapshotIdeaCaches(queryClient)

    updateIdeaInCaches(queryClient, 1, (idea) => ({
      ...idea,
      hasVoted: true,
      voteCount: 7,
    }))
    restoreIdeaCaches(queryClient, snapshot)

    expect(queryClient.getQueryData<IdeaPage>(LIST_KEY)).toEqual(page)
    expect(queryClient.getQueryData<IdeaSummary>(DETAIL_KEY)).toEqual(IDEA_1)
  })
})
