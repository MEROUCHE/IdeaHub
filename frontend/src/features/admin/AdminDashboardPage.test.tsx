import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { delay, http, HttpResponse, type HttpHandler } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { toast } from "sonner"
import { afterEach, describe, expect, it, vi } from "vitest"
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

const ADMIN: UserDto = {
  id: 2,
  username: "ideahub-owner",
  email: "owner@example.com",
  role: "ADMIN",
}

const EMPTY_IDEAS_HANDLER = http.get("*/api/admin/ideas", () =>
  HttpResponse.json({
    content: [],
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  }),
)

function statsHandler() {
  return http.get("*/api/admin/stats", () =>
    HttpResponse.json({
      pendingIdeas: 2,
      publishedIdeas: 9,
      members: 8,
      totalVotes: 31,
    }),
  )
}

function renderAdmin(path = "/admin", extraHandlers: HttpHandler[] = []) {
  server.use(
    http.get("*/api/auth/me", () => HttpResponse.json(ADMIN)),
    EMPTY_IDEAS_HANDLER,
  )
  if (extraHandlers.length > 0) {
    server.use(...extraHandlers)
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [path],
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

function problem(status: number, detail: string) {
  return HttpResponse.json(
    { status, title: "Error", detail },
    { status },
  )
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe("AdminDashboardPage stats", () => {
  it("shows the four numbers with labels and thousands separators", async () => {
    server.use(
      http.get("*/api/admin/stats", () =>
        HttpResponse.json({
          pendingIdeas: 1234,
          publishedIdeas: 9,
          members: 8,
          totalVotes: 31,
        }),
      ),
    )
    renderAdmin()

    expect(
      await screen.findByRole("group", { name: "Pending review: 1,234" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("group", { name: "Published: 9" })).toBeInTheDocument()
    expect(screen.getByRole("group", { name: "Members: 8" })).toBeInTheDocument()
    expect(
      screen.getByRole("group", { name: "Total votes: 31" }),
    ).toBeInTheDocument()
    expect(screen.getByText("Live")).toBeInTheDocument()
  })

  it("renders zero values as 0", async () => {
    server.use(
      http.get("*/api/admin/stats", () =>
        HttpResponse.json({
          pendingIdeas: 0,
          publishedIdeas: 0,
          members: 0,
          totalVotes: 0,
        }),
      ),
    )
    renderAdmin()

    expect(
      await screen.findByRole("group", { name: "Pending review: 0" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("group", { name: "Total votes: 0" })).toBeInTheDocument()
  })

  it("shows skeleton cells first, then the numbers", async () => {
    server.use(
      http.get("*/api/admin/stats", async () => {
        await delay(150)
        return HttpResponse.json({
          pendingIdeas: 2,
          publishedIdeas: 9,
          members: 8,
          totalVotes: 31,
        })
      }),
    )
    renderAdmin()

    expect(
      screen.queryByRole("group", { name: /pending review/i }),
    ).not.toBeInTheDocument()

    expect(
      await screen.findByRole("group", { name: "Pending review: 2" }),
    ).toBeInTheDocument()
  })

  it("shows an error with retry and recovers", async () => {
    let failing = true
    server.use(
      http.get("*/api/admin/stats", () =>
        failing
          ? problem(400, "Bad request")
          : HttpResponse.json({
              pendingIdeas: 2,
              publishedIdeas: 9,
              members: 8,
              totalVotes: 31,
            }),
      ),
    )
    const user = userEvent.setup()
    renderAdmin()

    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeInTheDocument()

    failing = false
    await user.click(screen.getByRole("button", { name: "Try again" }))

    await waitFor(() =>
      expect(
        screen.getByRole("group", { name: "Pending review: 2" }),
      ).toBeInTheDocument(),
    )
  })
})

interface AdminIdeaFixture {
  id: number
  title: string
  category: string
  status: string
  isFeatured: boolean
  author: { id: number; username: string; fullName: string }
  createdAt: string
  publishedAt?: string
  updatedAt: string
  voteCount: number
  commentCount: number
}

function makeAdminIdea(
  overrides: Partial<AdminIdeaFixture> = {},
): AdminIdeaFixture {
  return {
    id: 1,
    title: "Borrowable electronics kits",
    category: "PROJECT",
    status: "PENDING",
    isFeatured: false,
    author: { id: 9, username: "ryen", fullName: "Ryen Haddad" },
    createdAt: "2026-12-11T12:00:00.000Z",
    updatedAt: "2026-12-11T12:00:00.000Z",
    voteCount: 0,
    commentCount: 0,
    ...overrides,
  }
}

const PENDING_IDEA = makeAdminIdea()
const APPROVED_IDEA = makeAdminIdea({
  id: 2,
  title: "Linux workshop for complete beginners",
  status: "APPROVED",
  isFeatured: true,
})

function ideasHandler(
  getIdeas: () => AdminIdeaFixture[],
  onRequest?: (url: URL) => void,
) {
  return http.get("*/api/admin/ideas", ({ request }) => {
    const url = new URL(request.url)
    onRequest?.(url)
    const status = url.searchParams.get("status") ?? "PENDING"
    const search = (url.searchParams.get("search") ?? "").toLowerCase()
    const page = Number(url.searchParams.get("page") ?? "0")
    let filtered =
      status === "ALL"
        ? [...getIdeas()]
        : getIdeas().filter((idea) => idea.status === status)
    if (search) {
      filtered = filtered.filter(
        (idea) =>
          idea.title.toLowerCase().includes(search) ||
          idea.author.username.toLowerCase().includes(search) ||
          idea.author.fullName.toLowerCase().includes(search),
      )
    }
    const content = filtered.slice(page * 10, page * 10 + 10)
    return HttpResponse.json({
      content,
      page,
      size: 10,
      totalElements: filtered.length,
      totalPages: Math.ceil(filtered.length / 10),
    })
  })
}

describe("IdeaManagementCard", () => {
  it("requests status=PENDING&page=0&size=10 first", async () => {
    const urls: URL[] = []
    renderAdmin("/admin", [
      statsHandler(),
      ideasHandler(() => [PENDING_IDEA], (url) => urls.push(url)),
    ])

    await screen.findByText("Borrowable electronics kits")
    expect(urls[0].searchParams.get("status")).toBe("PENDING")
    expect(urls[0].searchParams.get("page")).toBe("0")
    expect(urls[0].searchParams.get("size")).toBe("10")
    expect(
      screen.getByRole("link", { name: "Ryen Haddad" }),
    ).toHaveAttribute("href", "/members/9")
    expect(screen.getByText(/· Projects/)).toBeInTheDocument()
    expect(screen.getByText("Dec 11, 2026")).toBeInTheDocument()
  })

  it("sends the status and updates URL and aria-pressed on pill click", async () => {
    const urls: URL[] = []
    renderAdmin("/admin", [
      statsHandler(),
      ideasHandler(
        () => [PENDING_IDEA, APPROVED_IDEA],
        (url) => urls.push(url),
      ),
    ])
    const user = userEvent.setup()
    await screen.findByText("Borrowable electronics kits")

    await user.click(screen.getByRole("button", { name: "Approved" }))

    await waitFor(() =>
      expect(
        screen.getByText("Linux workshop for complete beginners"),
      ).toBeInTheDocument(),
    )
    expect(
      urls.some((url) => url.searchParams.get("status") === "APPROVED"),
    ).toBe(true)
    expect(screen.getByRole("button", { name: "Approved" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(screen.getByRole("button", { name: "Pending" })).toHaveAttribute(
      "aria-pressed",
      "false",
    )
    expect(
      screen.queryByText("Borrowable electronics kits"),
    ).not.toBeInTheDocument()
  })

  it("debounces the search input into the request and URL", async () => {
    const urls: URL[] = []
    renderAdmin("/admin", [
      statsHandler(),
      ideasHandler(
        () => [PENDING_IDEA, APPROVED_IDEA],
        (url) => urls.push(url),
      ),
    ])
    await screen.findByText("Borrowable electronics kits")

    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup()
    await user.type(
      screen.getByLabelText("Search title or author"),
      "linux",
    )

    expect(
      urls.some((url) => url.searchParams.has("search")),
    ).toBe(false)

    expect(
      await screen.findByText("No ideas match your filters."),
    ).toBeInTheDocument()
    vi.useRealTimers()
    expect(
      urls.some((url) => url.searchParams.get("search") === "linux"),
    ).toBe(true)
  })

  it("falls back to Pending for an invalid status in the URL", async () => {
    const urls: URL[] = []
    renderAdmin("/admin?status=BOGUS", [
      statsHandler(),
      ideasHandler(() => [PENDING_IDEA], (url) => urls.push(url)),
    ])

    await screen.findByText("Borrowable electronics kits")
    expect(urls[0].searchParams.get("status")).toBe("PENDING")
  })

  it("pages through results", async () => {
    const many = Array.from({ length: 12 }, (_, index) =>
      makeAdminIdea({ id: index + 1, title: `Idea ${index + 1}` }),
    )
    renderAdmin("/admin", [
      statsHandler(),
      ideasHandler(() => many),
    ])
    const user = userEvent.setup()
    await screen.findByText("Idea 1")

    await user.click(screen.getByRole("button", { name: /next/i }))

    expect(await screen.findByText("Idea 11")).toBeInTheDocument()
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument()
  })

  it("shows the bare empty state on the Pending tab with no search", async () => {
    renderAdmin("/admin", [statsHandler(), ideasHandler(() => [])])

    expect(
      await screen.findByText("Nothing waiting for review."),
    ).toBeInTheDocument()
  })

  it("shows the filtered empty state and clears filters", async () => {
    renderAdmin("/admin?status=APPROVED", [
      statsHandler(),
      ideasHandler(() => [PENDING_IDEA]),
    ])
    const user = userEvent.setup()

    expect(
      await screen.findByText("No ideas match your filters."),
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Clear filters" }))

    expect(
      await screen.findByText("Borrowable electronics kits"),
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Pending" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
  })

  it("links Review to the review page", async () => {
    renderAdmin("/admin", [
      statsHandler(),
      ideasHandler(() => [PENDING_IDEA]),
    ])

    expect(
      await screen.findByRole("link", { name: /review/i }),
    ).toHaveAttribute("href", "/admin/ideas/1")
  })
})

interface AdminCommentFixture {
  id: number
  content: string
  author: { id: number; username: string; fullName: string }
  ideaId: number
  ideaTitle: string
  ideaStatus: string
  createdAt: string
  updatedAt: string
}

function makeAdminComment(
  overrides: Partial<AdminCommentFixture> = {},
): AdminCommentFixture {
  return {
    id: 11,
    content: "Great idea, would love to join!",
    author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
    ideaId: 5,
    ideaTitle: "Repair cafe",
    ideaStatus: "APPROVED",
    createdAt: "2026-12-11T12:00:00.000Z",
    updatedAt: "2026-12-11T12:00:00.000Z",
    ...overrides,
  }
}

function adminCommentsHandler(getComments: () => AdminCommentFixture[]) {
  return http.get("*/api/admin/comments", ({ request }) => {
    const page = Number(new URL(request.url).searchParams.get("page") ?? "0")
    const all = getComments()
    return HttpResponse.json({
      content: all.slice(page * 10, page * 10 + 10),
      page,
      size: 10,
      totalElements: all.length,
      totalPages: Math.ceil(all.length / 10),
    })
  })
}

describe("RecentCommentsCard", () => {
  it("lists recent comments with idea links and status badges", async () => {
    renderAdmin("/admin", [
      statsHandler(),
      adminCommentsHandler(() => [makeAdminComment()]),
    ])

    expect(
      await screen.findByText("Great idea, would love to join!"),
    ).toBeInTheDocument()
    expect(screen.getByText("Bouchachi Mehdi")).toBeInTheDocument()
    expect(screen.getByText("Dec 11, 2026")).toBeInTheDocument()
    const ideaLink = screen.getByRole("link", { name: "Repair cafe" })
    expect(ideaLink).toHaveAttribute("href", "/admin/ideas/5")
    expect(screen.getAllByText("Approved").length).toBeGreaterThan(0)
    expect(
      screen.getByText("Great idea, would love to join!"),
    ).toHaveClass("line-clamp-2")
  })

  it("pages through recent comments", async () => {
    const many = Array.from({ length: 12 }, (_, index) =>
      makeAdminComment({
        id: index + 1,
        content: `Recent comment ${index + 1}`,
      }),
    )
    renderAdmin("/admin", [
      statsHandler(),
      adminCommentsHandler(() => many),
    ])
    const user = userEvent.setup()

    await screen.findByText("Recent comment 1")
    expect(screen.queryByText("Recent comment 12")).toBeNull()

    await user.click(screen.getByRole("button", { name: /next/i }))

    expect(await screen.findByText("Recent comment 12")).toBeInTheDocument()
  })

  it("shows the empty state when there are no comments", async () => {
    renderAdmin("/admin", [
      statsHandler(),
      adminCommentsHandler(() => []),
    ])

    expect(
      await screen.findByText("No comments yet."),
    ).toBeInTheDocument()
  })

  it("deletes a comment with confirmation, toast and cache count update", async () => {
    let comments = [makeAdminComment()]
    let feedCommentCount = 1
    renderAdmin("/admin", [
      statsHandler(),
      adminCommentsHandler(() => comments),
      http.delete("*/api/comments/11", () => {
        comments = []
        feedCommentCount = 0
        return new HttpResponse(null, { status: 204 })
      }),
      http.get("*/api/ideas", () =>
        HttpResponse.json({
          content: [
            {
              id: 5,
              title: "Repair cafe",
              excerpt: "A monthly cafe.",
              category: "COMMUNITY",
              author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
              publishedAt: "2026-12-11T12:00:00.000Z",
              voteCount: 0,
              commentCount: feedCommentCount,
              isFeatured: false,
              hasVoted: false,
            },
          ],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
        }),
      ),
    ])
    const user = userEvent.setup()

    await screen.findByText("Great idea, would love to join!")
    await user.click(screen.getByRole("button", { name: "Delete" }))

    const dialog = await screen.findByRole("dialog")
    await user.click(
      within(dialog).getByRole("button", { name: "Delete" }),
    )

    await waitFor(() =>
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith(
        "Comment deleted.",
      ),
    )
    await waitFor(() =>
      expect(
        screen.queryByText("Great idea, would love to join!"),
      ).not.toBeInTheDocument(),
    )

    await user.click(screen.getByRole("link", { name: "Feed" }))
    expect(
      await screen.findByText("Repair cafe"),
    ).toBeInTheDocument()
    expect(screen.getByText("0 comments")).toBeInTheDocument()
  })
})
