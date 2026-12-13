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
import { afterEach, describe, expect, it, vi } from "vitest"
import { authKeys } from "@/features/auth/keys"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { appRoutes } from "@/routes/router"
import { server } from "@/test/server"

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

  it("debounces search input into the URL and the request", async () => {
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
      await screen.findByText("Lofi library session", {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    vi.useRealTimers()
    expect(router.state.location.search).toContain("q=lofi")
    expect(
      requestedUrls.some(
        (url) => new URL(url).searchParams.get("search") === "lofi",
      ),
    ).toBe(true)
  })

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
        { timeout: 10000 },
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
})
