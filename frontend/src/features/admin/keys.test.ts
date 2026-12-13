import { QueryClient } from "@tanstack/react-query"
import { describe, expect, it } from "vitest"
import { adminKeys, invalidateAdminData } from "@/features/admin/keys"
import { ideaKeys } from "@/features/ideas/keys"
import { myIdeasKeys } from "@/features/my-ideas/keys"

describe("invalidateAdminData", () => {
  it("invalidates the admin, idea and my-ideas roots only", () => {
    const queryClient = new QueryClient()
    const statsKey = adminKeys.stats("42")
    const ideasKey = adminKeys.ideas("42", {
      status: "PENDING",
      page: 0,
      size: 10,
    })
    const feedKey = ideaKeys.list("42", {
      sort: "popular",
      page: 0,
      size: 10,
    })
    const mineKey = myIdeasKeys.list("42", { page: 0, size: 10 })
    const otherKey = ["other"] as const

    for (const key of [statsKey, ideasKey, feedKey, mineKey, otherKey]) {
      queryClient.setQueryData(key, [])
    }

    invalidateAdminData(queryClient, "42")

    expect(queryClient.getQueryState(statsKey)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(ideasKey)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(feedKey)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(mineKey)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(otherKey)?.isInvalidated).toBe(false)
  })
})
