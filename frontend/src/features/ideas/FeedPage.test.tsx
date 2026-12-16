import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { delay, http, HttpResponse } from "msw"
import {
  createMemoryRouter,
  RouterProvider,
} from "react-router"
import { toast } from "sonner"
import { afterEach, describe, expect, it, vi } from "vitest"
import { authKeys } from "@/features/auth/keys"
import type { UserDto } from "@/features/auth/useCurrentUser"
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

const USER: UserDto = {
  id: 42,
  username: "amina",
  email: "amina@example.com",
  fullName: "Amina Kaci",
  role: "MEMBER",
}

interface IdeaFixture {
  id: number
  title: string
  excerpt: string
  category: string
  author: { id: number; username: string; fullName: string }
  publishedAt: string
  voteCount: number
  commentCount: number
  isFeatured: boolean
  hasVoted: boolean
}

function makeIdea(overrides: Partial<IdeaFixture> = {}): IdeaFixture {
  return {
    id: 1,
    title: "A shared library of CSCC learning resources",
    excerpt: "Organize the tutorials members already share in chat.",
    category: "EDUCATION",
    author: { id: 1, username: "amina", fullName: "Amina Kaci" },
    publishedAt: "2026-12-11T12:00:00.000Z",
    voteCount: 6,
    commentCount: 1,
    isFeatured: false,
    hasVoted: false,
    ...overrides,
  }
}

function pageResponse(
  content: IdeaFixture[],
  totalPages = 1,
  page = 0,
) {
  return {
    content,
    page,
    size: 10,
    totalElements: content.length,
    totalPages,
  }
}

function meHandler(user: UserDto | null) {
  return http.get("*/api/auth/me", () =>
    user
      ? HttpResponse.json(user)
      : HttpResponse.json(
          { status: 401, title: "Unauthorized", detail: "Not authenticated" },
          { status: 401 },
        ),
  )
}

function renderFeed(path = "/") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [path],
  })
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { ...result, router, queryClient }
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe("FeedPage", () => {
  it("renders cards from the API with the pinned strip and default params", async () => {
    const requestedUrls: string[] = []
    server.use(
      meHandler(null),
      http.get("*/api/ideas", ({ request }) => {
        requestedUrls.push(request.url)
        return HttpResponse.json(
          pageResponse([
            makeIdea({ isFeatured: true }),
            makeIdea({ id: 2, title: "Campus repair cafe", isFeatured: true }),
          ]),
        )
      }),
    )
    renderFeed()

    expect(
      await screen.findByText("A shared library of CSCC learning resources"),
    ).toBeInTheDocument()
    expect(screen.getByText("Campus repair cafe")).toBeInTheDocument()
    expect(screen.getAllByText("Pinned by the owner")).toHaveLength(2)
    expect(requestedUrls).toHaveLength(1)
    const first = new URL(requestedUrls[0])
    expect(first.searchParams.get("sort")).toBe("popular")
    expect(first.searchParams.get("page")).toBe("0")
    expect(first.searchParams.get("size")).toBe("10")
  })

  it("fetches the feed once after the current user resolves", async () => {
    const requestedUrls: string[] = []
    server.use(
      http.get("*/api/auth/me", async () => {
        await delay(30)
        return HttpResponse.json(USER)
      }),
      http.get("*/api/ideas", ({ request }) => {
        requestedUrls.push(request.url)
        return HttpResponse.json(pageResponse([makeIdea()]))
      }),
    )
    renderFeed()

    expect(
      await screen.findByText("A shared library of CSCC learning resources"),
    ).toBeInTheDocument()
    expect(requestedUrls).toHaveLength(1)
  })

  it(
    "debounces search input into the URL and the request",
    async () => {
    const requestedUrls: string[] = []
    server.use(
      meHandler(null),
      http.get("*/api/ideas", ({ request }) => {
        requestedUrls.push(request.url)
        const search = new URL(request.url).searchParams.get("search")
        if (search) {
          return HttpResponse.json(
            pageResponse([makeIdea({ id: 9, title: "Lofi library session" })]),
          )
        }
        return HttpResponse.json(pageResponse([makeIdea()]))
      }),
    )
    const { router } = renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup()
    await user.type(screen.getByLabelText("Search ideas"), "lofi")

    expect(
      requestedUrls.some((url) =>
        new URL(url).searchParams.has("search"),
      ),
    ).toBe(false)

    expect(
      await screen.findByText("Lofi library session"),
    ).toBeInTheDocument()
    vi.useRealTimers()
    expect(router.state.location.search).toContain("q=lofi")
    expect(
      requestedUrls.some(
        (url) => new URL(url).searchParams.get("search") === "lofi",
      ),
    ).toBe(true)
    },
  )

  it("sends the category and updates the URL and aria-pressed on chip click", async () => {
    const requestedUrls: string[] = []
    server.use(
      meHandler(null),
      http.get("*/api/ideas", ({ request }) => {
        requestedUrls.push(request.url)
        return HttpResponse.json(pageResponse([makeIdea()]))
      }),
    )
    const user = userEvent.setup()
    const { router } = renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    await user.click(screen.getByRole("button", { name: "Events" }))

    await waitFor(() =>
      expect(
        requestedUrls.some(
          (url) => new URL(url).searchParams.get("category") === "EVENT",
        ),
      ).toBe(true),
    )
    expect(router.state.location.search).toContain("category=EVENT")
    expect(screen.getByRole("button", { name: "Events" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(screen.getByRole("button", { name: "All Ideas" })).toHaveAttribute(
      "aria-pressed",
      "false",
    )
  })

  it("sends sort=recent when the sort changes", async () => {
    const requestedUrls: string[] = []
    server.use(
      meHandler(null),
      http.get("*/api/ideas", ({ request }) => {
        requestedUrls.push(request.url)
        return HttpResponse.json(pageResponse([makeIdea()]))
      }),
    )
    const user = userEvent.setup()
    const { router } = renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    await user.click(screen.getByRole("combobox", { name: /sort ideas/i }))
    await user.click(
      await screen.findByRole("option", { name: "Most recent" }),
    )

    await waitFor(() =>
      expect(
        requestedUrls.some(
          (url) => new URL(url).searchParams.get("sort") === "recent",
        ),
      ).toBe(true),
    )
    expect(router.state.location.search).toContain("sort=recent")
  })

  it("sends page=1 and updates the URL to page=2 on Next", async () => {
    const requestedUrls: string[] = []
    server.use(
      meHandler(null),
      http.get("*/api/ideas", ({ request }) => {
        requestedUrls.push(request.url)
        const page = Number(new URL(request.url).searchParams.get("page"))
        return HttpResponse.json(
          pageResponse([makeIdea({ id: page + 1, title: `Idea page ${page}` })], 3, page),
        )
      }),
    )
    const user = userEvent.setup()
    const { router } = renderFeed()
    await screen.findByText("Idea page 0")

    await user.click(screen.getByRole("button", { name: /next/i }))

    expect(
      await screen.findByText("Idea page 1"),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(router.state.location.search).toContain("page=2"),
    )
    expect(
      requestedUrls.some(
        (url) => new URL(url).searchParams.get("page") === "1",
      ),
    ).toBe(true)
  })

  it("shows the bare empty state without filters", async () => {
    server.use(
      meHandler(null),
      http.get("*/api/ideas", () => HttpResponse.json(pageResponse([]))),
    )
    renderFeed()

    expect(
      await screen.findByRole("heading", { name: "No ideas yet" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Be the first to propose one."),
    ).toBeInTheDocument()
    for (const link of screen.getAllByRole("link", {
      name: "Propose an idea",
    })) {
      expect(link).toHaveAttribute("href", "/ideas/new")
    }
  })

  it("shows the filtered empty state and clears filters", async () => {
    server.use(
      meHandler(null),
      http.get("*/api/ideas", ({ request }) => {
        const search = new URL(request.url).searchParams.get("search")
        if (search) {
          return HttpResponse.json(pageResponse([]))
        }
        return HttpResponse.json(pageResponse([makeIdea()]))
      }),
    )
    const user = userEvent.setup()
    const { router } = renderFeed("/?q=zzz")

    expect(
      await screen.findByRole("heading", { name: "No ideas found" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Try a different search or category."),
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Clear filters" }))

    expect(
      await screen.findByText("A shared library of CSCC learning resources"),
    ).toBeInTheDocument()
    expect(router.state.location.search).toBe("")
  })

  it("shows the error state and retries", async () => {
    let attempts = 0
    server.use(
      meHandler(null),
      http.get("*/api/ideas", () => {
        attempts += 1
        if (attempts === 1) {
          return HttpResponse.json(
            { status: 400, title: "Bad request", detail: "Boom" },
            { status: 400 },
          )
        }
        return HttpResponse.json(pageResponse([makeIdea()]))
      }),
    )
    const user = userEvent.setup()
    renderFeed()

    expect(
      await screen.findByRole(
        "button",
        { name: "Try again" },
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Try again" }))

    expect(
      await screen.findByText("A shared library of CSCC learning resources"),
    ).toBeInTheDocument()
  })

  it("shows the loading skeleton while the request is pending", async () => {
    server.use(
      meHandler(null),
      http.get("*/api/ideas", async () => {
        await delay(120)
        return HttpResponse.json(pageResponse([makeIdea()]))
      }),
    )
    const { container } = renderFeed()

    expect(container.querySelectorAll("article").length).toBeGreaterThan(0)

    expect(
      await screen.findByText("A shared library of CSCC learning resources"),
    ).toBeInTheDocument()
  })

  it("refetches with the member key after login instead of the visitor cache", async () => {
    let signedIn = false
    server.use(
      http.get("*/api/auth/me", () =>
        signedIn
          ? HttpResponse.json(USER)
          : HttpResponse.json(
              { status: 401, title: "Unauthorized", detail: "Not authenticated" },
              { status: 401 },
            ),
      ),
      http.get("*/api/ideas", () =>
        HttpResponse.json(
          pageResponse([makeIdea({ hasVoted: signedIn })]),
        ),
      ),
    )
    const { queryClient } = renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    const visitorVote = screen.getByRole("button", { name: "Vote, 6 votes" })
    expect(visitorVote).toHaveAttribute("aria-pressed", "false")
    expect(queryClient.getQueryData(authKeys.me)).toBeNull()

    signedIn = true
    queryClient.setQueryData(authKeys.me, USER)

    const memberVote = await screen.findByRole("button", {
      name: "Remove your vote, 6 votes",
    })
    expect(memberVote).toHaveAttribute("aria-pressed", "true")
  })

  it("optimistically updates the vote before the response, then matches the server", async () => {
    server.use(
      meHandler(USER),
      http.get("*/api/ideas", () =>
        HttpResponse.json(pageResponse([makeIdea()])),
      ),
      http.put("*/api/ideas/1/vote", async () => {
        await delay(400)
        return HttpResponse.json({ ideaId: 1, voteCount: 42, hasVoted: true })
      }),
    )
    const user = userEvent.setup()
    renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))

    const optimistic = await screen.findByRole("button", {
      name: "Remove your vote, 7 votes",
    })
    expect(optimistic).toHaveAttribute("aria-pressed", "true")
    expect(optimistic).toBeDisabled()

    expect(
      await screen.findByRole("button", { name: "Remove your vote, 42 votes" }),
    ).toBeEnabled()
  })

  it("sends DELETE and decrements when the idea is already voted", async () => {
    const methods: string[] = []
    server.use(
      meHandler(USER),
      http.get("*/api/ideas", () =>
        HttpResponse.json(pageResponse([makeIdea({ hasVoted: true })])),
      ),
      http.delete("*/api/ideas/1/vote", async () => {
        methods.push("DELETE")
        await delay(80)
        return HttpResponse.json({ ideaId: 1, voteCount: 5, hasVoted: false })
      }),
    )
    const user = userEvent.setup()
    renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    await user.click(
      screen.getByRole("button", { name: "Remove your vote, 6 votes" }),
    )

    expect(
      await screen.findByRole("button", { name: "Vote, 5 votes" }),
    ).toHaveAttribute("aria-pressed", "false")
    expect(methods).toEqual(["DELETE"])
  })

  it("rolls back and shows the generic toast on a 500", async () => {
    server.use(
      meHandler(USER),
      http.get("*/api/ideas", () =>
        HttpResponse.json(pageResponse([makeIdea()])),
      ),
      http.put("*/api/ideas/1/vote", async () => {
        await delay(120)
        return HttpResponse.json(
          { status: 500, title: "Server error", detail: "Boom" },
          { status: 500 },
        )
      }),
    )
    const user = userEvent.setup()
    renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))
    await screen.findByRole("button", { name: "Remove your vote, 7 votes" })

    const rolledBack = await screen.findByRole("button", {
      name: "Vote, 6 votes",
    })
    expect(rolledBack).toHaveAttribute("aria-pressed", "false")
    expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
      "Could not update your vote. Please try again.",
    )
  })

  it("rolls back with the archived toast on a 409", async () => {
    server.use(
      meHandler(USER),
      http.get("*/api/ideas", () =>
        HttpResponse.json(pageResponse([makeIdea()])),
      ),
      http.put("*/api/ideas/1/vote", () =>
        HttpResponse.json(
          { status: 409, title: "Conflict", detail: "Archived" },
          { status: 409 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))

    expect(
      await screen.findByRole("button", { name: "Vote, 6 votes" }),
    ).toBeInTheDocument()
    expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
      "This idea is archived and no longer accepts votes.",
    )
  })

  it("shows the unavailable toast on a 404", async () => {
    server.use(
      meHandler(USER),
      http.get("*/api/ideas", () =>
        HttpResponse.json(pageResponse([makeIdea()])),
      ),
      http.put("*/api/ideas/1/vote", () =>
        HttpResponse.json(
          { status: 404, title: "Not found", detail: "Missing" },
          { status: 404 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "This idea is no longer available.",
      ),
    )
  })

  it("redirects a visitor to login with a toast and sends no request", async () => {
    let putRequests = 0
    server.use(
      meHandler(null),
      http.get("*/api/ideas", () =>
        HttpResponse.json(pageResponse([makeIdea()])),
      ),
      http.put("*/api/ideas/1/vote", () => {
        putRequests += 1
        return HttpResponse.json({ ideaId: 1, voteCount: 7, hasVoted: true })
      }),
    )
    const user = userEvent.setup()
    const { router } = renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    )
    expect(router.state.location.search).toBe("?next=%2F")
    expect(vi.mocked(toast.error)).toHaveBeenCalledWith("Log in to vote.")
    expect(putRequests).toBe(0)
  })

  it("sends exactly one request on a double click", async () => {
    let putRequests = 0
    server.use(
      meHandler(USER),
      http.get("*/api/ideas", () =>
        HttpResponse.json(pageResponse([makeIdea()])),
      ),
      http.put("*/api/ideas/1/vote", async () => {
        putRequests += 1
        await delay(150)
        return HttpResponse.json({ ideaId: 1, voteCount: 7, hasVoted: true })
      }),
    )
    const user = userEvent.setup()
    renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))
    await user.click(
      await screen.findByRole("button", { name: "Remove your vote, 7 votes" }),
    )

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Remove your vote, 7 votes" }),
      ).toBeEnabled(),
    )
    expect(putRequests).toBe(1)
  })

  it("keeps the vote consistent across category filters", async () => {
    let serverIdea = makeIdea()
    server.use(
      meHandler(USER),
      http.get("*/api/ideas", () =>
        HttpResponse.json(pageResponse([serverIdea])),
      ),
      http.put("*/api/ideas/1/vote", () => {
        serverIdea = { ...serverIdea, voteCount: 7, hasVoted: true }
        return HttpResponse.json({ ideaId: 1, voteCount: 7, hasVoted: true })
      }),
    )
    const user = userEvent.setup()
    const { router } = renderFeed()
    await screen.findByText("A shared library of CSCC learning resources")

    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))
    expect(
      await screen.findByRole("button", { name: "Remove your vote, 7 votes" }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Events" }))
    await waitFor(() =>
      expect(router.state.location.search).toContain("category=EVENT"),
    )
    expect(
      await screen.findByRole("button", { name: "Remove your vote, 7 votes" }),
    ).toHaveAttribute("aria-pressed", "true")

    await user.click(screen.getByRole("button", { name: "All Ideas" }))
    await waitFor(() =>
      expect(router.state.location.search).toBe(""),
    )
    expect(
      await screen.findByRole("button", { name: "Remove your vote, 7 votes" }),
    ).toHaveAttribute("aria-pressed", "true")
  })
})
