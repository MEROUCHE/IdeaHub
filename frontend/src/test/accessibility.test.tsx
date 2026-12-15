import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen } from "@testing-library/react"
import { http, HttpResponse, type HttpHandler } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { afterEach, describe, expect, it } from "vitest"
import { axe } from "vitest-axe"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { appRoutes } from "@/routes/router"
import { server } from "@/test/server"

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

const AUTHOR = { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" }

const IDEA_SUMMARY = {
  id: 1,
  title: "Repair cafe",
  excerpt: "A monthly cafe where students fix broken items together.",
  category: "COMMUNITY",
  author: AUTHOR,
  publishedAt: "2026-12-11T12:00:00.000Z",
  voteCount: 6,
  commentCount: 1,
  isFeatured: true,
  hasVoted: false,
}

const IDEA_DETAIL = {
  ...IDEA_SUMMARY,
  description: "A monthly cafe where students fix broken items together.",
  status: "PENDING",
  createdAt: "2026-12-10T12:00:00.000Z",
  updatedAt: "2026-12-10T12:00:00.000Z",
  publishedAt: undefined,
}

function renderPage(
  path: string,
  user: UserDto | null,
  handlers: HttpHandler[] = [],
) {
  server.use(
    http.get("*/api/auth/me", () =>
      user
        ? HttpResponse.json(user)
        : HttpResponse.json(
            { status: 401, title: "Unauthorized", detail: "Not authenticated" },
            { status: 401 },
          ),
    ),
  )
  if (handlers.length > 0) {
    server.use(...handlers)
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 10 } },
  })
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [path],
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

async function expectNoViolations(container: HTMLElement) {
  const results = await axe(container, {
    rules: { "color-contrast": { enabled: false } },
  })
  expect(results.violations).toEqual([])
}

afterEach(() => {
  cleanup()
})

describe("accessibility smoke tests", () => {
  it("feed page has no violations", async () => {
    const { container } = renderPage("/", null, [
      http.get("*/api/ideas", () =>
        HttpResponse.json({
          content: [IDEA_SUMMARY],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
        }),
      ),
    ])
    await screen.findByRole("heading", { name: "Community ideas" })
    await expectNoViolations(container)
  })

  it("idea detail page has no violations", async () => {
    const { container } = renderPage("/ideas/1", MEMBER, [
      http.get("*/api/ideas/1", () => HttpResponse.json(IDEA_DETAIL)),
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json({
          content: [],
          page: 0,
          size: 10,
          totalElements: 0,
          totalPages: 0,
        }),
      ),
    ])
    await screen.findByRole("heading", { name: "Repair cafe" })
    await expectNoViolations(container)
  })

  it("login page has no violations", async () => {
    const { container } = renderPage("/login", null)
    await screen.findByRole("heading", { name: "Welcome back." })
    await expectNoViolations(container)
  })

  it("join page has no violations", async () => {
    const { container } = renderPage("/join", null)
    await screen.findByRole("heading", { name: "Join IdeaHub" })
    await expectNoViolations(container)
  })

  it("propose page has no violations", async () => {
    const { container } = renderPage("/ideas/new", MEMBER)
    await screen.findByRole("heading", { name: "Propose an idea" })
    await expectNoViolations(container)
  })

  it("edit page has no violations", async () => {
    const { container } = renderPage("/my-ideas/1/edit", MEMBER, [
      http.get("*/api/ideas/1", () => HttpResponse.json(IDEA_DETAIL)),
    ])
    await screen.findByRole("heading", { name: "Edit your idea" })
    await expectNoViolations(container)
  })

  it("profile page has no violations", async () => {
    const { container } = renderPage("/profile", MEMBER, [
      http.get("*/api/profile", () =>
        HttpResponse.json({
          id: 42,
          username: "mehdi",
          email: "mehdi@example.com",
          fullName: "Bouchachi Mehdi",
          role: "MEMBER",
          bio: "Software engineer",
          avatarUrl: "",
          createdAt: "2026-01-01T12:00:00.000Z",
        }),
      ),
    ])
    await screen.findByRole("heading", { name: "My profile" })
    await expectNoViolations(container)
  })

  it("my ideas page has no violations", async () => {
    const { container } = renderPage("/my-ideas", MEMBER, [
      http.get("*/api/me/ideas", () =>
        HttpResponse.json({
          content: [
            {
              id: 1,
              title: "Repair cafe",
              category: "COMMUNITY",
              status: "PENDING",
              createdAt: "2026-12-10T12:00:00.000Z",
              voteCount: 0,
              commentCount: 0,
            },
          ],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
        }),
      ),
    ])
    await screen.findByRole("heading", { name: "Repair cafe" })
    await expectNoViolations(container)
  })

  it("admin dashboard has no violations", async () => {
    const { container } = renderPage("/admin", ADMIN, [
      http.get("*/api/admin/stats", () =>
        HttpResponse.json({
          pendingIdeas: 2,
          publishedIdeas: 9,
          members: 8,
          totalVotes: 31,
        }),
      ),
      http.get("*/api/admin/ideas", () =>
        HttpResponse.json({
          content: [
            {
              id: 1,
              title: "Repair cafe",
              category: "COMMUNITY",
              status: "PENDING",
              isFeatured: false,
              author: AUTHOR,
              createdAt: "2026-12-11T12:00:00.000Z",
              updatedAt: "2026-12-11T12:00:00.000Z",
              voteCount: 0,
              commentCount: 0,
            },
          ],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
        }),
      ),
      http.get("*/api/admin/comments", () =>
        HttpResponse.json({
          content: [],
          page: 0,
          size: 10,
          totalElements: 0,
          totalPages: 0,
        }),
      ),
    ])
    await screen.findByRole("heading", { name: "Idea management" })
    await expectNoViolations(container)
  })

  it("member profile page has no violations", async () => {
    const { container } = renderPage("/members/42", null, [
      http.get("*/api/users/42", () =>
        HttpResponse.json({
          id: 42,
          username: "mehdi",
          fullName: "Bouchachi Mehdi",
          bio: "Software engineer",
          avatarUrl: null,
          role: "MEMBER",
          memberSince: "2026-01-01T12:00:00.000Z",
          publishedIdeas: 1,
          votesReceived: 6,
        }),
      ),
      http.get("*/api/ideas", () =>
        HttpResponse.json({
          content: [IDEA_SUMMARY],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
        }),
      ),
    ])
    await screen.findByRole("heading", { name: "Bouchachi Mehdi" })
    await expectNoViolations(container)
  })

  it("review page has no violations", async () => {
    const { container } = renderPage("/admin/ideas/1", ADMIN, [
      http.get("*/api/ideas/1", () => HttpResponse.json(IDEA_DETAIL)),
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json({
          content: [],
          page: 0,
          size: 10,
          totalElements: 0,
          totalPages: 0,
        }),
      ),
    ])
    await screen.findByRole("heading", { name: "Repair cafe" })
    await expectNoViolations(container)
  })
})
