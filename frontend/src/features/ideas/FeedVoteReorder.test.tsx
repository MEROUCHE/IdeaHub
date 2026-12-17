import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { delay, http, HttpResponse } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ideaKeys } from "@/features/ideas/keys"
import type { IdeaPage } from "@/features/ideas/useIdeasFeed"
import { appRoutes } from "@/routes/router"
import { server } from "@/test/server"

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

if (typeof Element.prototype.hasPointerCapture !== "function") {
  Element.prototype.hasPointerCapture = () => false
}
if (typeof Element.prototype.setPointerCapture !== "function") {
  Element.prototype.setPointerCapture = () => {}
}
if (typeof Element.prototype.releasePointerCapture !== "function") {
  Element.prototype.releasePointerCapture = () => {}
}
if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {}
}

const USER = {
  id: 42,
  username: "amina",
  email: "amina@example.com",
  fullName: "Amina Kaci",
  role: "MEMBER",
}

function makeIdea(
  id: number,
  title: string,
  overrides: Record<string, unknown> = {},
) {
  return {
    id,
    title,
    excerpt: `${title} excerpt.`,
    category: "COMMUNITY",
    author: { id: 1, username: "amina", fullName: "Amina Kaci" },
    publishedAt: "2026-12-10T12:00:00.000Z",
    voteCount: 5,
    commentCount: 0,
    isFeatured: false,
    hasVoted: false,
    ...overrides,
  }
}

function pageOf(content: ReturnType<typeof makeIdea>[]) {
  return { content, page: 0, size: 10, totalElements: content.length, totalPages: 1 }
}

function renderFeed(path = "/") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 10 } },
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, queryClient }
}

function cardTitles() {
  return screen
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent?.trim() ?? "")
}

function meAndFeed(ideas: ReturnType<typeof makeIdea>[], seen?: string[]) {
  return [
    http.get("*/api/auth/me", () => HttpResponse.json(USER)),
    http.get("*/api/ideas", ({ request }) => {
      seen?.push(request.url)
      return HttpResponse.json(pageOf(ideas))
    }),
  ]
}

beforeEach(() => {
  vi.useRealTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe("FeedPage live re-ordering", () => {
  it("moves a voted card up immediately, before the server answers", async () => {
    let responded = false
    server.use(
      ...meAndFeed([
        makeIdea(1, "Top idea", { voteCount: 6, publishedAt: "2026-12-11T12:00:00.000Z" }),
        makeIdea(2, "Rising idea", { voteCount: 6, publishedAt: "2026-12-10T12:00:00.000Z" }),
      ]),
      http.put("*/api/ideas/2/vote", async () => {
        await delay(1500)
        responded = true
        return HttpResponse.json({ ideaId: 2, hasVoted: true, voteCount: 7 })
      }),
    )
    const user = userEvent.setup()
    renderFeed()

    await screen.findByText("Rising idea")
    await user.click(
      screen.getAllByRole("button", { name: "Vote, 6 votes" })[1],
    )

    await waitFor(() => expect(cardTitles()[0]).toContain("Rising idea"))
    expect(responded).toBe(false)
  }, 15000)

  it("moves an un-voted card back down", async () => {
    server.use(
      ...meAndFeed([
        makeIdea(2, "Voted idea", { voteCount: 7, hasVoted: true, publishedAt: "2026-12-10T12:00:00.000Z" }),
        makeIdea(1, "Newer idea", { voteCount: 6, publishedAt: "2026-12-12T12:00:00.000Z" }),
      ]),
      http.delete("*/api/ideas/2/vote", () =>
        HttpResponse.json({ ideaId: 2, hasVoted: false, voteCount: 6 }),
      ),
    )
    const user = userEvent.setup()
    renderFeed()

    await screen.findByText("Voted idea")
    await user.click(
      screen.getByRole("button", { name: "Remove your vote, 7 votes" }),
    )

    await waitFor(() => expect(cardTitles()[0]).toContain("Newer idea"))
  })

  it("keeps a pinned idea first when another idea gains votes", async () => {
    server.use(
      ...meAndFeed([
        makeIdea(1, "Pinned idea", { voteCount: 1, isFeatured: true }),
        makeIdea(2, "Popular idea", { voteCount: 10 }),
      ]),
      http.put("*/api/ideas/2/vote", () =>
        HttpResponse.json({ ideaId: 2, hasVoted: true, voteCount: 11 }),
      ),
    )
    const user = userEvent.setup()
    renderFeed()

    await screen.findByText("Popular idea")
    await user.click(screen.getByRole("button", { name: "Vote, 10 votes" }))

    await screen.findByRole("button", { name: "Remove your vote, 11 votes" })
    expect(cardTitles()[0]).toContain("Pinned idea")
  })

  it("never reorders with sort=recent", async () => {
    server.use(
      ...meAndFeed([
        makeIdea(1, "Newest idea", { voteCount: 1, publishedAt: "2026-12-12T12:00:00.000Z" }),
        makeIdea(2, "Older idea", { voteCount: 50, publishedAt: "2026-12-01T12:00:00.000Z" }),
      ]),
      http.put("*/api/ideas/1/vote", () =>
        HttpResponse.json({ ideaId: 1, hasVoted: true, voteCount: 2 }),
      ),
    )
    const user = userEvent.setup()
    renderFeed("/?sort=recent")

    await screen.findByText("Older idea")
    await user.click(screen.getByRole("button", { name: "Vote, 1 votes" }))

    await screen.findByRole("button", { name: "Remove your vote, 2 votes" })
    expect(cardTitles()).toEqual([
      expect.stringContaining("Newest idea"),
      expect.stringContaining("Older idea"),
    ])
  })

  it("rolls back the order when the vote fails with a 500", async () => {
    server.use(
      ...meAndFeed([
        makeIdea(1, "Top idea", { voteCount: 6, publishedAt: "2026-12-11T12:00:00.000Z" }),
        makeIdea(2, "Rising idea", { voteCount: 6, publishedAt: "2026-12-10T12:00:00.000Z" }),
      ]),
      http.put("*/api/ideas/2/vote", () =>
        HttpResponse.json(
          { status: 500, title: "Error", detail: "Boom" },
          { status: 500 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderFeed()

    await screen.findByText("Rising idea")
    await user.click(
      screen.getAllByRole("button", { name: "Vote, 6 votes" })[1],
    )

    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "Vote, 6 votes" })[1],
      ).toBeInTheDocument(),
    )
    expect(cardTitles()[0]).toContain("Top idea")
  })

  it("re-sorts cached popular lists for other pages and filters", async () => {
    server.use(
      ...meAndFeed([
        makeIdea(1, "Top idea", { voteCount: 6 }),
        makeIdea(2, "Rising idea", { voteCount: 6 }),
      ]),
      http.put("*/api/ideas/2/vote", () =>
        HttpResponse.json({ ideaId: 2, hasVoted: true, voteCount: 7 }),
      ),
    )
    const user = userEvent.setup()
    const { queryClient } = renderFeed()

    await screen.findByText("Rising idea")
    const otherPageKey = ideaKeys.list("42", {
      sort: "popular",
      page: 1,
      size: 10,
    })
    const categoryKey = ideaKeys.list("42", {
      sort: "popular",
      page: 0,
      size: 10,
      category: "PROJECT",
    })
    const cached = pageOf([
      makeIdea(1, "Top idea", { voteCount: 6 }),
      makeIdea(2, "Rising idea", { voteCount: 6 }),
    ])
    queryClient.setQueryData(otherPageKey, cached)
    queryClient.setQueryData(categoryKey, cached)

    await user.click(
      screen.getAllByRole("button", { name: "Vote, 6 votes" })[1],
    )
    await screen.findByRole("button", { name: "Remove your vote, 7 votes" })

    expect(
      queryClient.getQueryData<IdeaPage>(otherPageKey)?.content?.map((i) => i.id),
    ).toEqual([2, 1])
    expect(
      queryClient.getQueryData<IdeaPage>(categoryKey)?.content?.map((i) => i.id),
    ).toEqual([2, 1])
  })

  it("keeps the re-ordered order after navigating away and back", async () => {
    let feedIdeas = [
      makeIdea(1, "Top idea", { voteCount: 6, publishedAt: "2026-12-11T12:00:00.000Z" }),
      makeIdea(2, "Rising idea", { voteCount: 6, publishedAt: "2026-12-10T12:00:00.000Z" }),
    ]
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(USER)),
      http.get("*/api/ideas", () => HttpResponse.json(pageOf(feedIdeas))),
      http.put("*/api/ideas/2/vote", () => {
        feedIdeas = [
          makeIdea(2, "Rising idea", {
            voteCount: 7,
            hasVoted: true,
            publishedAt: "2026-12-10T12:00:00.000Z",
          }),
          makeIdea(1, "Top idea", {
            voteCount: 6,
            publishedAt: "2026-12-11T12:00:00.000Z",
          }),
        ]
        return HttpResponse.json({ ideaId: 2, hasVoted: true, voteCount: 7 })
      }),
      http.get("*/api/ideas/2", () =>
        HttpResponse.json({
          ...makeIdea(2, "Rising idea", { voteCount: 7, hasVoted: true }),
          description: "Details.",
          status: "APPROVED",
        }),
      ),
      http.get("*/api/ideas/2/comments", () =>
        HttpResponse.json(pageOf([]) as never),
      ),
    )
    const user = userEvent.setup()
    const { router, queryClient } = renderFeed()

    await screen.findByText("Rising idea")
    await user.click(
      screen.getAllByRole("button", { name: "Vote, 6 votes" })[1],
    )
    await screen.findByRole("button", { name: "Remove your vote, 7 votes" })
    expect(cardTitles()[0]).toContain("Rising idea")

    await act(async () => {
      await router.navigate("/ideas/2")
    })
    await screen.findByRole("heading", { name: "Rising idea", level: 1 })

    await act(async () => {
      await router.navigate(-1)
    })
    expect(
      queryClient.getQueryData<IdeaPage>(
        ideaKeys.list("42", { sort: "popular", page: 0, size: 10 }),
      )?.content?.map((idea) => idea.id),
    ).toEqual([2, 1])
    await screen.findByText("Rising idea")
    expect(cardTitles()[0]).toContain("Rising idea")
  })
})
