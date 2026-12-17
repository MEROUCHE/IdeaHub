import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { delay, http, HttpResponse } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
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

function makeIdea(id: number, title: string, voteCount: number) {
  return {
    id,
    title,
    excerpt: `${title} excerpt.`,
    category: "COMMUNITY",
    author: { id: 1, username: "amina", fullName: "Amina Kaci" },
    publishedAt: "2026-12-10T12:00:00.000Z",
    voteCount,
    commentCount: 0,
    isFeatured: false,
    hasVoted: false,
  }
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
  return router
}

beforeEach(() => {
  vi.useRealTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe("vote settle refetch", () => {
  it("refetches the active popular list once, 1200 ms after the last settled vote", async () => {
    const seen: string[] = []
    let serverIdeas = [
      makeIdea(1, "Top idea", 6),
      makeIdea(2, "Rising idea", 5),
    ]
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(USER)),
      http.get("*/api/ideas", ({ request }) => {
        seen.push(request.url)
        return HttpResponse.json({
          content: serverIdeas,
          page: 0,
          size: 10,
          totalElements: serverIdeas.length,
          totalPages: 1,
        })
      }),
      http.put("*/api/ideas/2/vote", () => {
        serverIdeas = [
          makeIdea(2, "Rising idea", 6),
          makeIdea(1, "Top idea", 6),
        ]
        return HttpResponse.json({ ideaId: 2, hasVoted: true, voteCount: 6 })
      }),
    )
    const user = userEvent.setup()
    renderFeed()

    await screen.findByText("Rising idea")
    expect(seen).toHaveLength(1)

    vi.useFakeTimers({ shouldAdvanceTime: true })
    await user.click(screen.getByRole("button", { name: "Vote, 5 votes" }))
    await screen.findByRole("button", { name: "Remove your vote, 6 votes" })
    expect(seen).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(900)
    expect(seen).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(600)
    await waitFor(() => expect(seen).toHaveLength(2))
    expect(new URL(seen[1]).searchParams.get("sort")).toBe("popular")
  })

  it("several quick votes produce only one refetch", async () => {
    const seen: string[] = []
    const ideas = [
      makeIdea(1, "Idea one", 11),
      makeIdea(2, "Idea two", 22),
      makeIdea(3, "Idea three", 33),
    ]
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(USER)),
      http.get("*/api/ideas", ({ request }) => {
        seen.push(request.url)
        return HttpResponse.json({
          content: ideas,
          page: 0,
          size: 10,
          totalElements: ideas.length,
          totalPages: 1,
        })
      }),
      http.put("*/api/ideas/:ideaId/vote", ({ params }) =>
        HttpResponse.json({
          ideaId: Number(params.ideaId),
          hasVoted: true,
          voteCount: 99,
        }),
      ),
    )
    const user = userEvent.setup()
    renderFeed()

    await screen.findByText("Idea one")
    expect(seen).toHaveLength(1)

    vi.useFakeTimers({ shouldAdvanceTime: true })
    await user.click(screen.getByRole("button", { name: "Vote, 11 votes" }))
    await screen.findByRole("button", { name: "Remove your vote, 99 votes" })
    await user.click(screen.getByRole("button", { name: "Vote, 22 votes" }))
    await screen.findAllByRole("button", { name: "Remove your vote, 99 votes" })
    expect(seen).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(1200)
    await waitFor(() => expect(seen).toHaveLength(2))

    await vi.advanceTimersByTimeAsync(2400)
    expect(seen).toHaveLength(2)
  })

  it("does not refetch while a vote is still in flight", async () => {
    const seen: string[] = []
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(USER)),
      http.get("*/api/ideas", ({ request }) => {
        seen.push(request.url)
        return HttpResponse.json({
          content: [makeIdea(1, "Top idea", 6), makeIdea(2, "Rising idea", 5)],
          page: 0,
          size: 10,
          totalElements: 2,
          totalPages: 1,
        })
      }),
      http.put("*/api/ideas/2/vote", async () => {
        await delay(3000)
        return HttpResponse.json({ ideaId: 2, hasVoted: true, voteCount: 6 })
      }),
    )
    const user = userEvent.setup()
    renderFeed()

    await screen.findByText("Rising idea")
    expect(seen).toHaveLength(1)

    vi.useFakeTimers({ shouldAdvanceTime: true })
    await user.click(screen.getByRole("button", { name: "Vote, 5 votes" }))

    await vi.advanceTimersByTimeAsync(1500)
    expect(seen).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(1600)
    await screen.findByRole("button", { name: "Remove your vote, 6 votes" })
    expect(seen).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(900)
    expect(seen).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(600)
    await waitFor(() => expect(seen).toHaveLength(2))
  })

  it("does not refetch recent lists", async () => {
    const seen: string[] = []
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(USER)),
      http.get("*/api/ideas", ({ request }) => {
        seen.push(request.url)
        return HttpResponse.json({
          content: [makeIdea(1, "Top idea", 6)],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
        })
      }),
      http.put("*/api/ideas/1/vote", () =>
        HttpResponse.json({ ideaId: 1, hasVoted: true, voteCount: 7 }),
      ),
    )
    const user = userEvent.setup()
    renderFeed("/?sort=recent")

    await screen.findByText("Top idea")
    expect(seen).toHaveLength(1)

    vi.useFakeTimers({ shouldAdvanceTime: true })
    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))
    await screen.findByRole("button", { name: "Remove your vote, 7 votes" })

    await vi.advanceTimersByTimeAsync(2400)
    expect(seen).toHaveLength(1)
    expect(new URL(seen[0]).searchParams.get("sort")).toBe("recent")
  })
})
