import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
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

const MEMBER = {
  id: 7,
  username: "amina",
  fullName: "Amina Kaci",
  bio: "Software engineer and community organizer.",
  avatarUrl: null,
  role: "MEMBER",
  memberSince: "2026-01-01T12:00:00.000Z",
  publishedIdeas: 3,
  votesReceived: 12,
}

const VISITOR: UserDto | null = null
const OWNER: UserDto = {
  id: 7,
  username: "amina",
  email: "amina@example.com",
  role: "MEMBER",
}

function makeIdea(id: number, title: string) {
  return {
    id,
    title,
    excerpt: "An idea by Amina.",
    category: "COMMUNITY",
    author: { id: 7, username: "amina", fullName: "Amina Kaci" },
    publishedAt: "2026-12-11T12:00:00.000Z",
    voteCount: 6,
    commentCount: 1,
    isFeatured: false,
    hasVoted: false,
  }
}

function page(content: ReturnType<typeof makeIdea>[], totalPages = 1, p = 0) {
  return {
    content,
    page: p,
    size: 10,
    totalElements: content.length,
    totalPages,
  }
}

function renderMember(
  user: UserDto | null,
  path = "/members/7",
  handlers: Parameters<typeof server.use> = [],
) {
  server.use(
    http.get("*/api/auth/me", () =>
      user
        ? HttpResponse.json(user)
        : HttpResponse.json(
            {
              status: 401,
              title: "Unauthorized",
              detail: "Not authenticated",
            },
            { status: 401 },
          ),
    ),
    ...handlers,
  )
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

function memberAndIdeas(
  ideas: ReturnType<typeof makeIdea>[],
  totalPages = 1,
  seen?: URL[],
) {
  return [
    http.get("*/api/users/7", () => HttpResponse.json(MEMBER)),
    http.get("*/api/ideas", ({ request }) => {
      seen?.push(new URL(request.url))
      const p = Number(new URL(request.url).searchParams.get("page") ?? "0")
      const content = p === 0 ? ideas : [makeIdea(99, "Second page idea")]
      return HttpResponse.json(page(content, totalPages, p))
    }),
  ]
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("MemberProfilePage", () => {
  it("renders the public profile, stats and ideas filtered by authorId", async () => {
    const seen: URL[] = []
    renderMember(VISITOR, "/members/7", [
      ...memberAndIdeas([makeIdea(1, "Repair cafe")], 1, seen),
    ])

    expect(
      await screen.findByRole("heading", { name: "Amina Kaci" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/@amina · Member · Member since Jan 1, 2026/),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Software engineer and community organizer."),
    ).toBeInTheDocument()
    expect(screen.getByText("3 published ideas")).toBeInTheDocument()
    expect(screen.getByText("12 votes received")).toBeInTheDocument()
    expect(
      await screen.findByRole("link", { name: /repair cafe/i }),
    ).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Edit profile" })).toBeNull()
    expect(seen[0]?.searchParams.get("authorId")).toBe("7")
  })

  it("shows a placeholder when the member has no bio", async () => {
    renderMember(VISITOR, "/members/7", [
      http.get("*/api/users/7", () =>
        HttpResponse.json({ ...MEMBER, bio: null }),
      ),
      http.get("*/api/ideas", () => HttpResponse.json(page([]))),
    ])

    expect(await screen.findByText("No bio yet.")).toBeInTheDocument()
  })

  it("shows the Edit profile button only to the owner", async () => {
    renderMember(OWNER, "/members/7", [
      ...memberAndIdeas([makeIdea(1, "Repair cafe")]),
    ])

    const edit = await screen.findByRole("link", { name: "Edit profile" })
    expect(edit).toHaveAttribute("href", "/profile")
  })

  it("shows an empty state when the member has no published ideas", async () => {
    renderMember(VISITOR, "/members/7", [...memberAndIdeas([])])

    expect(
      await screen.findByRole("heading", { name: "No published ideas yet" }),
    ).toBeInTheDocument()
  })

  it("shows the 404 page for an unknown member", async () => {
    renderMember(VISITOR, "/members/999", [
      http.get("*/api/users/999", () =>
        HttpResponse.json(
          { status: 404, title: "Not found", detail: "No such user" },
          { status: 404 },
        ),
      ),
      http.get("*/api/ideas", () => HttpResponse.json(page([]))),
    ])

    expect(
      await screen.findByRole("heading", { name: /404 — page not found/i }),
    ).toBeInTheDocument()
  })

  it("shows an error state when the profile fails to load", async () => {
    renderMember(VISITOR, "/members/7", [
      http.get("*/api/users/7", () =>
        HttpResponse.json(
          { status: 500, title: "Error", detail: "Boom" },
          { status: 500 },
        ),
      ),
      http.get("*/api/ideas", () => HttpResponse.json(page([]))),
    ])

    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeInTheDocument()
  })

  it("paginates the author's ideas keeping authorId", async () => {
    const seen: URL[] = []
    const user = userEvent.setup()
    renderMember(VISITOR, "/members/7", [
      ...memberAndIdeas([makeIdea(1, "First page idea")], 2, seen),
    ])

    await screen.findByRole("link", { name: /first page idea/i })
    await user.click(screen.getByRole("button", { name: /next/i }))

    expect(
      await screen.findByRole("link", { name: /second page idea/i }),
    ).toBeInTheDocument()
    const last = seen[seen.length - 1]
    expect(last?.searchParams.get("authorId")).toBe("7")
    expect(last?.searchParams.get("page")).toBe("1")
  })

  it("redirects a visitor who tries to vote to login", async () => {
    const user = userEvent.setup()
    const router = renderMember(VISITOR, "/members/7", [
      ...memberAndIdeas([makeIdea(1, "Repair cafe")]),
    ])

    await screen.findByRole("link", { name: /repair cafe/i })
    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith("Log in to vote."),
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    )
  })

  it("lets a logged-in visitor vote on the member's ideas", async () => {
    const user = userEvent.setup()
    let voted = false
    server.use(
      http.put("*/api/ideas/1/vote", () => {
        voted = true
        return HttpResponse.json({ ideaId: 1, hasVoted: true, voteCount: 7 })
      }),
    )
    renderMember(OWNER, "/members/7", [
      ...memberAndIdeas([makeIdea(1, "Repair cafe")]),
    ])

    await screen.findByRole("link", { name: /repair cafe/i })
    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))

    await waitFor(() => expect(voted).toBe(true))
    expect(
      await screen.findByRole("button", { name: "Remove your vote, 7 votes" }),
    ).toBeInTheDocument()
  })
})
