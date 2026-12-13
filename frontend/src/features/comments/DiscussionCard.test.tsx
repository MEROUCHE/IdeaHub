import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { toast } from "sonner"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { UserDto } from "@/features/auth/useCurrentUser"
import type { CommentDto } from "@/features/comments/useComments"
import type { IdeaDetail } from "@/features/ideas/useIdea"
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

const OTHER_AUTHOR = { id: 9, username: "samir", fullName: "Samir Bellkacem" }

function makeDetail(overrides: Partial<IdeaDetail> = {}): IdeaDetail {
  return {
    id: 1,
    title: "A shared library of CSCC learning resources",
    description: "Organize the tutorials members already share in chat.",
    category: "EDUCATION",
    status: "APPROVED",
    author: { id: 1, username: "amina", fullName: "Amina Kaci" },
    publishedAt: "2026-12-11T12:00:00.000Z",
    createdAt: "2026-12-10T12:00:00.000Z",
    updatedAt: "2026-12-11T12:00:00.000Z",
    voteCount: 6,
    commentCount: 1,
    isFeatured: false,
    hasVoted: false,
    ...overrides,
  }
}

function makeComment(
  id: number,
  overrides: Partial<CommentDto> = {},
): CommentDto {
  const day = String(9 + id).padStart(2, "0")
  return {
    id,
    content: `Comment ${id}`,
    author: OTHER_AUTHOR,
    createdAt: `2026-12-${day}T12:00:00.000Z`,
    updatedAt: `2026-12-${day}T12:00:00.000Z`,
    ...overrides,
  }
}

function commentsPage(content: CommentDto[], page = 0, totalPages = 1) {
  return { content, page, size: 10, totalElements: content.length, totalPages }
}

function problem(status: number, detail: string, errors?: Record<string, string>) {
  return HttpResponse.json(
    { status, title: "Error", detail, errors },
    { status },
  )
}

function renderDetail(user: UserDto | null, detail: IdeaDetail) {
  server.use(
    http.get("*/api/auth/me", () =>
      user
        ? HttpResponse.json(user)
        : HttpResponse.json(
            { status: 401, title: "Unauthorized", detail: "Not authenticated" },
            { status: 401 },
          ),
    ),
    http.get("*/api/ideas/1", () => HttpResponse.json(detail)),
  )
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createMemoryRouter(appRoutes, {
    initialEntries: ["/ideas/1"],
  })
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { ...result, router }
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("DiscussionCard", () => {
  it("renders comments oldest first with Edited only when changed", async () => {
    const older = makeComment(1, { content: "First <script>alert(1)</script>" })
    const newer = makeComment(2, {
      content: "Second <b>now</b>",
      updatedAt: "2026-12-20T12:00:00.000Z",
    })
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([older, newer])),
      ),
    )
    const { container } = renderDetail(MEMBER, makeDetail({ commentCount: 2 }))

    await screen.findByText(/First/)
    expect(screen.getAllByText("Edited")).toHaveLength(1)
    const bodyText = container.textContent ?? ""
    expect(bodyText.indexOf("First")).toBeLessThan(bodyText.indexOf("Second"))
    expect(screen.getByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument()
    expect(container.querySelector("script")).toBeNull()
    expect(container.querySelector("b")).toBeNull()
  })

  it("shows the login box to a visitor and no form", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([makeComment(1)])),
      ),
    )
    renderDetail(null, makeDetail())

    await screen.findByText("Comment 1", {}, { timeout: 5000 })
    expect(screen.getByText(/Log in to join the discussion\./)).toBeInTheDocument()
    expect(screen.queryByPlaceholderText("Share your thoughts")).toBeNull()
    const loginLinks = screen.getAllByRole("link", { name: "Log in" })
    expect(
      loginLinks.some(
        (link) => link.getAttribute("href") === "/login?next=%2Fideas%2F1",
      ),
    ).toBe(true)
  })

  it("shows the form to a member on an approved idea", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([makeComment(1)])),
      ),
    )
    renderDetail(MEMBER, makeDetail())

    expect(
      await screen.findByPlaceholderText("Share your thoughts"),
    ).toBeInTheDocument()
    expect(screen.getByText("0/1000 characters")).toBeInTheDocument()
  })

  it("shows the published note to a member on a pending idea", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([])),
      ),
    )
    renderDetail(
      MEMBER,
      makeDetail({ status: "PENDING", publishedAt: undefined }),
    )

    expect(
      await screen.findByText("Comments open once the idea is published."),
    ).toBeInTheDocument()
    expect(screen.queryByPlaceholderText("Share your thoughts")).toBeNull()
  })

  it("shows the archived note to a member and keeps existing comments", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([makeComment(1)])),
      ),
    )
    renderDetail(MEMBER, makeDetail({ status: "ARCHIVED" }))

    expect(await screen.findByText("Comment 1")).toBeInTheDocument()
    expect(
      screen.getByText("This idea is archived. New comments are closed."),
    ).toBeInTheDocument()
    expect(screen.queryByPlaceholderText("Share your thoughts")).toBeNull()
  })

  it("posts a comment, clears the field, updates counts everywhere", async () => {
    let comments = [makeComment(1)]
    let feedCommentCount = 1
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage(comments)),
      ),
      http.post("*/api/ideas/1/comments", async ({ request }) => {
        const body = (await request.json()) as { content: string }
        comments = [
          ...comments,
          makeComment(2, {
            content: body.content,
            author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
            createdAt: "2026-12-12T12:00:00.000Z",
            updatedAt: "2026-12-12T12:00:00.000Z",
          }),
        ]
        feedCommentCount += 1
        return HttpResponse.json(comments[comments.length - 1], {
          status: 201,
        })
      }),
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
    )
    const user = userEvent.setup()
    renderDetail(MEMBER, makeDetail())

    const input = await screen.findByPlaceholderText("Share your thoughts")
    await user.type(input, "Nice idea!")
    await user.click(screen.getByRole("button", { name: /post comment/i }))

    expect(await screen.findByText("Nice idea!")).toBeInTheDocument()
    expect(input).toHaveValue("")
    expect(screen.getByText("Comment posted.")).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getAllByText("2 comments")).toHaveLength(2),
    )

    await user.click(screen.getByRole("link", { name: /back to feed/i }))
    expect(
      await screen.findByText("A shared library of CSCC learning resources"),
    ).toBeInTheDocument()
    expect(screen.getByText("2 comments")).toBeInTheDocument()
  })

  it("rejects empty input with a field error", async () => {
    let postRequests = 0
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([])),
      ),
      http.post("*/api/ideas/1/comments", () => {
        postRequests += 1
        return HttpResponse.json(makeComment(2), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderDetail(MEMBER, makeDetail({ commentCount: 0 }))

    await user.click(
      await screen.findByRole("button", { name: /post comment/i }),
    )

    expect(
      await screen.findByText("Write a comment first."),
    ).toBeInTheDocument()
    expect(postRequests).toBe(0)
  })

  it("turns the counter red and rejects input over 1000 characters", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([])),
      ),
    )
    const user = userEvent.setup()
    renderDetail(MEMBER, makeDetail({ commentCount: 0 }))

    const input = await screen.findByPlaceholderText("Share your thoughts")
    fireEvent.change(input, { target: { value: "a".repeat(1001) } })

    expect(screen.getByText("1001/1000 characters")).toHaveClass(
      "text-destructive",
    )

    await user.click(screen.getByRole("button", { name: /post comment/i }))

    expect(
      await screen.findByText("Comment must be at most 1000 characters."),
    ).toBeInTheDocument()
  })

  it("lets the owner edit a comment and cancel the edit", async () => {
    let comments = [
      makeComment(1, {
        content: "Original text",
        author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
      }),
    ]
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage(comments)),
      ),
      http.put("*/api/comments/1", async ({ request }) => {
        const body = (await request.json()) as { content: string }
        comments = comments.map((comment) =>
          comment.id === 1
            ? {
                ...comment,
                content: body.content,
                updatedAt: "2026-12-15T12:00:00.000Z",
              }
            : comment,
        )
        return HttpResponse.json(comments[0])
      }),
    )
    const user = userEvent.setup()
    renderDetail(MEMBER, makeDetail())

    await screen.findByText("Original text")
    await user.click(screen.getByRole("button", { name: "Edit" }))
    const editor = screen.getByLabelText("Edit comment")
    await user.clear(editor)
    await user.type(editor, "Discard me")
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(screen.getByText("Original text")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Edit" }))
    const editorAgain = screen.getByLabelText("Edit comment")
    await user.clear(editorAgain)
    await user.type(editorAgain, "Edited text")
    await user.click(screen.getByRole("button", { name: "Save" }))

    expect(await screen.findByText("Edited text")).toBeInTheDocument()
    expect(screen.getByText("Edited")).toBeInTheDocument()
  })

  it("lets the owner delete a comment after confirmation", async () => {
    let comments = [
      makeComment(1, {
        content: "Delete me",
        author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
      }),
    ]
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage(comments)),
      ),
      http.delete("*/api/comments/1", () => {
        comments = comments.filter((comment) => comment.id !== 1)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderDetail(MEMBER, makeDetail())

    await screen.findByText("Delete me")
    await user.click(screen.getByRole("button", { name: "Delete" }))

    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("heading", { name: "Delete this comment?" }),
    ).toBeInTheDocument()
    await user.click(within(dialog).getByRole("button", { name: "Delete" }))

    await waitFor(() =>
      expect(screen.queryByText("Delete me")).not.toBeInTheDocument(),
    )
    expect(screen.getAllByText("0 comments")).toHaveLength(2)
  })

  it("shows actions only on the member's own comments", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(
          commentsPage([
            makeComment(1, {
              author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
            }),
            makeComment(2),
          ]),
        ),
      ),
    )
    renderDetail(MEMBER, makeDetail({ commentCount: 2 }))

    await screen.findByText("Comment 1", {}, { timeout: 5000 })
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1)
    expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(1)
  })

  it("lets an admin delete every comment but edit only their own", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(
          commentsPage([
            makeComment(1, {
              author: { id: 2, username: "ideahub-owner", fullName: "Owner" },
            }),
            makeComment(2),
          ]),
        ),
      ),
    )
    renderDetail(ADMIN, makeDetail({ commentCount: 2 }))

    await screen.findByText("Comment 1", {}, { timeout: 5000 })
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1)
    expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(2)
  })

  it("appends the next page on Load more comments", async () => {
    const all = Array.from({ length: 12 }, (_, index) =>
      makeComment(index + 1),
    )
    server.use(
      http.get("*/api/ideas/1/comments", ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get("page"))
        return HttpResponse.json(
          commentsPage(all.slice(page * 10, page * 10 + 10), page, 2),
        )
      }),
    )
    const user = userEvent.setup()
    renderDetail(MEMBER, makeDetail({ commentCount: 12 }))

    await screen.findByText("Comment 10")
    expect(screen.queryByText("Comment 12")).toBeNull()

    await user.click(
      screen.getByRole("button", { name: "Load more comments" }),
    )

    expect(await screen.findByText("Comment 12")).toBeInTheDocument()
  })

  it("shows the unavailable toast on a 404 when posting", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([])),
      ),
      http.post("*/api/ideas/1/comments", () => problem(404, "Not found")),
    )
    const user = userEvent.setup()
    renderDetail(MEMBER, makeDetail({ commentCount: 0 }))

    const input = await screen.findByPlaceholderText("Share your thoughts")
    await user.type(input, "Hello there")
    await user.click(screen.getByRole("button", { name: /post comment/i }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "This idea is no longer available.",
      ),
    )
    expect(input).toHaveValue("Hello there")
  })

  it("shows the archived toast on a 409 when posting", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([])),
      ),
      http.post("*/api/ideas/1/comments", () => problem(409, "Archived")),
    )
    const user = userEvent.setup()
    renderDetail(MEMBER, makeDetail({ commentCount: 0 }))

    const input = await screen.findByPlaceholderText("Share your thoughts")
    await user.type(input, "Hello there")
    await user.click(screen.getByRole("button", { name: /post comment/i }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "This idea is archived. New comments are closed.",
      ),
    )
  })

  it("maps a 400 errors map onto the content field", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([])),
      ),
      http.post("*/api/ideas/1/comments", () =>
        problem(400, "Validation failed", { content: "Comment is too long." }),
      ),
    )
    const user = userEvent.setup()
    renderDetail(MEMBER, makeDetail({ commentCount: 0 }))

    const input = await screen.findByPlaceholderText("Share your thoughts")
    await user.type(input, "Hello there")
    await user.click(screen.getByRole("button", { name: /post comment/i }))

    expect(
      await screen.findByText("Comment is too long."),
    ).toBeInTheDocument()
  })

  it("shows the generic toast on a 500 and keeps the typed text", async () => {
    server.use(
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json(commentsPage([])),
      ),
      http.post("*/api/ideas/1/comments", () => problem(500, "Boom")),
    )
    const user = userEvent.setup()
    renderDetail(MEMBER, makeDetail({ commentCount: 0 }))

    const input = await screen.findByPlaceholderText("Share your thoughts")
    await user.type(input, "Hello there")
    await user.click(screen.getByRole("button", { name: /post comment/i }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Something went wrong. Please try again.",
      ),
    )
    expect(input).toHaveValue("Hello there")
  })
})
