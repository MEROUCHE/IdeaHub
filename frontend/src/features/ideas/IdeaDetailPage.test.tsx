import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { delay, http, HttpResponse } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { toast } from "sonner"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { UserDto } from "@/features/auth/useCurrentUser"
import type { IdeaDetail } from "@/features/ideas/useIdea"
import { appRoutes } from "@/routes/router"
import { server } from "@/test/server"

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {}
}

const OWNER: UserDto = {
  id: 1,
  username: "amina",
  email: "amina@example.com",
  fullName: "Amina Kaci",
  role: "MEMBER",
}

const MEMBER: UserDto = {
  id: 42,
  username: "mehdi",
  email: "mehdi@example.com",
  fullName: "Bouchachi Mehdi",
  role: "MEMBER",
}

const ADMIN: UserDto = {
  id: 2,
  username: "ideahub-owner",
  email: "owner@example.com",
  role: "ADMIN",
}

function makeDetail(overrides: Partial<IdeaDetail> = {}): IdeaDetail {
  return {
    id: 1,
    title: "A shared library of CSCC learning resources",
    description: "First line\nSecond line with <b>x</b> and <script>alert(1)</script>",
    category: "EDUCATION",
    status: "APPROVED",
    author: { id: 1, username: "amina", fullName: "Amina Kaci" },
    publishedAt: "2026-12-11T12:00:00.000Z",
    createdAt: "2026-12-10T12:00:00.000Z",
    updatedAt: "2026-12-11T12:00:00.000Z",
    voteCount: 6,
    commentCount: 2,
    isFeatured: true,
    hasVoted: false,
    ...overrides,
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

function renderAt(path: string, user: UserDto | null) {
  server.use(
    meHandler(user),
    http.get("*/api/ideas/1/comments", () =>
      HttpResponse.json({
        content: [],
        page: 0,
        size: 10,
        totalElements: 0,
        totalPages: 0,
      }),
    ),
  )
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
  vi.clearAllMocks()
})

describe("IdeaDetailPage", () => {
  it("renders the fields of an approved idea and the description as plain text", async () => {
    server.use(
      http.get("*/api/ideas/1", () => HttpResponse.json(makeDetail())),
    )
    renderAt("/ideas/1", MEMBER)

    expect(
      await screen.findByRole("heading", {
        name: "A shared library of CSCC learning resources",
      }),
    ).toBeInTheDocument()
    expect(document.title).toBe(
      "A shared library of CSCC learning resources - IdeaHub",
    )
    expect(screen.getByText("Pinned by the owner")).toBeInTheDocument()
    expect(screen.getByText("Education")).toBeInTheDocument()
    expect(screen.getByText("Amina Kaci")).toBeInTheDocument()
    expect(screen.getByText("Dec 11, 2026")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Vote, 6 votes" }),
    ).toBeInTheDocument()
    expect(screen.getAllByText("2 comments")).toHaveLength(2)
    expect(screen.getByText("Discussion")).toBeInTheDocument()
    expect(
      await screen.findByText("No comments yet. Start the discussion."),
    ).toBeInTheDocument()

    const description = screen.getByText(/First line/)
    expect(description.textContent).toContain("<b>x</b>")
    expect(description.textContent).toContain("<script>alert(1)</script>")
    expect(description).toHaveClass("whitespace-pre-wrap")
    expect(description.querySelector("b")).toBeNull()
    expect(description.querySelector("script")).toBeNull()
  })

  it("shows the not-found page on a 404", async () => {
    server.use(
      http.get("*/api/ideas/1", () => problem(404, "Not found")),
    )
    renderAt("/ideas/1", MEMBER)

    expect(
      await screen.findByRole(
        "heading",
        { name: "404 — Page not found" },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
  })

  it(
    "shows the error state with retry on a 500",
    async () => {
      let failing = true
      server.use(
        http.get("*/api/ideas/1", () =>
          failing
            ? problem(500, "Boom")
            : HttpResponse.json(makeDetail()),
        ),
      )
      const user = userEvent.setup()
      renderAt("/ideas/1", MEMBER)

      expect(
        await screen.findByRole(
          "button",
          { name: "Try again" },
          { timeout: 15000 },
        ),
      ).toBeInTheDocument()

      failing = false
      await user.click(screen.getByRole("button", { name: "Try again" }))

      expect(
        await screen.findByRole("heading", {
          name: "A shared library of CSCC learning resources",
        }),
      ).toBeInTheDocument()
    },
    30000,
  )

  it("shows the status badge and a disabled vote button for a pending idea", async () => {
    server.use(
      http.get("*/api/ideas/1", () =>
        HttpResponse.json(
          makeDetail({ status: "PENDING", publishedAt: undefined }),
        ),
      ),
    )
    renderAt("/ideas/1", MEMBER)

    expect(await screen.findByText("Pending")).toBeInTheDocument()
    const vote = screen.getByRole("button", { name: "Vote, 6 votes" })
    expect(vote).toBeDisabled()
    expect(vote).toHaveAttribute(
      "title",
      "Voting opens once the idea is published.",
    )
    expect(screen.queryByText("Dec 11, 2026")).not.toBeInTheDocument()
  })

  it("shows the author an Edit idea button", async () => {
    server.use(
      http.get("*/api/ideas/1", () => HttpResponse.json(makeDetail())),
    )
    renderAt("/ideas/1", OWNER)

    expect(
      await screen.findByRole("link", { name: /edit idea/i }),
    ).toHaveAttribute("href", "/my-ideas/1/edit")
    expect(
      screen.queryByRole("link", { name: "Review" }),
    ).not.toBeInTheDocument()
  })

  it("shows an admin a Review button", async () => {
    server.use(
      http.get("*/api/ideas/1", () => HttpResponse.json(makeDetail())),
    )
    renderAt("/ideas/1", ADMIN)

    expect(
      await screen.findByRole("link", { name: "Review" }),
    ).toHaveAttribute("href", "/admin/ideas/1")
    expect(
      screen.queryByRole("link", { name: /edit idea/i }),
    ).not.toBeInTheDocument()
  })

  it("shows neither action to a visitor", async () => {
    server.use(
      http.get("*/api/ideas/1", () => HttpResponse.json(makeDetail())),
    )
    renderAt("/ideas/1", null)

    await screen.findByRole("heading", {
      name: "A shared library of CSCC learning resources",
    })
    expect(
      screen.queryByRole("link", { name: /edit idea/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "Review" }),
    ).not.toBeInTheDocument()
  })

  it("shows the rejection reason box to the owner of a rejected idea", async () => {
    server.use(
      http.get("*/api/ideas/1", () =>
        HttpResponse.json(
          makeDetail({
            status: "REJECTED",
            rejectionReason: "Needs a clearer problem statement.",
          }),
        ),
      ),
    )
    renderAt("/ideas/1", OWNER)

    expect(
      await screen.findByRole("heading", { name: "Reason from the owner" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Needs a clearer problem statement."),
    ).toBeInTheDocument()
  })

  it("votes optimistically on the detail page and stays consistent back on the feed", async () => {
    let serverIdea = makeDetail()
    server.use(
      http.get("*/api/ideas", () =>
        HttpResponse.json({
          content: [
            {
              id: serverIdea.id,
              title: serverIdea.title,
              excerpt: serverIdea.excerpt,
              category: serverIdea.category,
              author: serverIdea.author,
              publishedAt: serverIdea.publishedAt,
              voteCount: serverIdea.voteCount,
              commentCount: serverIdea.commentCount,
              isFeatured: serverIdea.isFeatured,
              hasVoted: serverIdea.hasVoted,
            },
          ],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
        }),
      ),
      http.get("*/api/ideas/1", () => HttpResponse.json(serverIdea)),
      http.put("*/api/ideas/1/vote", async () => {
        await delay(120)
        serverIdea = { ...serverIdea, voteCount: 42, hasVoted: true }
        return HttpResponse.json({ ideaId: 1, voteCount: 42, hasVoted: true })
      }),
    )
    const user = userEvent.setup()
    const router = renderAt("/ideas/1", MEMBER)
    await screen.findByRole("heading", {
      name: "A shared library of CSCC learning resources",
    })

    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))

    const optimistic = await screen.findByRole("button", {
      name: "Remove your vote, 7 votes",
    })
    expect(optimistic).toHaveAttribute("aria-pressed", "true")

    expect(
      await screen.findByRole("button", {
        name: "Remove your vote, 42 votes",
      }),
    ).toBeEnabled()

    await user.click(screen.getByRole("link", { name: /back to feed/i }))

    expect(
      await screen.findByRole("button", {
        name: "Remove your vote, 42 votes",
      }),
    ).toBeEnabled()
    expect(router.state.location.pathname).toBe("/")
  })

  it("redirects a visitor vote click to login with the toast", async () => {
    let putRequests = 0
    server.use(
      http.get("*/api/ideas/1", () => HttpResponse.json(makeDetail())),
      http.put("*/api/ideas/1/vote", () => {
        putRequests += 1
        return HttpResponse.json({ ideaId: 1, voteCount: 7, hasVoted: true })
      }),
    )
    const user = userEvent.setup()
    const router = renderAt("/ideas/1", null)
    await screen.findByRole("heading", {
      name: "A shared library of CSCC learning resources",
    })

    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    )
    expect(router.state.location.search).toBe("?next=%2Fideas%2F1")
    expect(vi.mocked(toast.error)).toHaveBeenCalledWith("Log in to vote.")
    expect(putRequests).toBe(0)
  })

  it("navigates from a feed card to the detail page", async () => {
    server.use(
      http.get("*/api/ideas", () =>
        HttpResponse.json({
          content: [
            {
              id: 1,
              title: "A shared library of CSCC learning resources",
              excerpt: "Organize the tutorials.",
              category: "EDUCATION",
              author: { id: 1, username: "amina", fullName: "Amina Kaci" },
              publishedAt: "2026-12-11T12:00:00.000Z",
              voteCount: 6,
              commentCount: 2,
              isFeatured: true,
              hasVoted: false,
            },
          ],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
        }),
      ),
      http.get("*/api/ideas/1", () => HttpResponse.json(makeDetail())),
    )
    const user = userEvent.setup()
    const router = renderAt("/", MEMBER)

    await user.click(
      await screen.findByRole("link", {
        name: /a shared library of cscc learning resources/i,
      }),
    )

    expect(
      await screen.findByRole("heading", {
        name: "A shared library of CSCC learning resources",
      }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/ideas/1")
  })
})
