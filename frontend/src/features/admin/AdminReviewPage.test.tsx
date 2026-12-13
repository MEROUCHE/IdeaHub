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

const ADMIN: UserDto = {
  id: 2,
  username: "ideahub-owner",
  email: "owner@example.com",
  role: "ADMIN",
}

function makeDetail(overrides: Partial<IdeaDetail> = {}): IdeaDetail {
  return {
    id: 1,
    title: "Repair cafe",
    description: "A monthly cafe where students fix broken items together.",
    category: "COMMUNITY",
    status: "PENDING",
    author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
    createdAt: "2026-12-10T12:00:00.000Z",
    publishedAt: undefined,
    updatedAt: "2026-12-10T12:00:00.000Z",
    voteCount: 6,
    commentCount: 1,
    isFeatured: false,
    hasVoted: false,
    ...overrides,
  }
}

const COMMENTS_HANDLER = http.get("*/api/ideas/1/comments", () =>
  HttpResponse.json({
    content: [
      {
        id: 11,
        content: "Great idea!",
        author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
        createdAt: "2026-12-11T12:00:00.000Z",
        updatedAt: "2026-12-11T12:00:00.000Z",
      },
    ],
    page: 0,
    size: 10,
    totalElements: 1,
    totalPages: 1,
  }),
)

function renderReview(
  detail: IdeaDetail,
  extraHandlers: HttpHandler[] = [],
  path = "/admin/ideas/1",
  user: UserDto | null = ADMIN,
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
    http.get("*/api/ideas/1", () => HttpResponse.json(detail)),
    COMMENTS_HANDLER,
  )
  if (extraHandlers.length > 0) {
    server.use(...extraHandlers)
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 10 } },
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

function problem(status: number, detail: string, errors?: Record<string, string>) {
  return HttpResponse.json(
    { status, title: "Error", detail, errors },
    { status },
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("AdminReviewPage", () => {
  it("shows Approve and Reject for a pending idea", async () => {
    renderReview(makeDetail())

    expect(
      await screen.findByRole("button", { name: "Approve" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Reject" })).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Pin to top" }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: /open public page/i })).toHaveAttribute(
      "href",
      "/ideas/1",
    )
    expect(screen.getByText(/Submitted Dec 10, 2026/)).toBeInTheDocument()
  })

  it("shows Pin to top and Archive for an approved idea", async () => {
    renderReview(
      makeDetail({
        status: "APPROVED",
        publishedAt: "2026-12-11T12:00:00.000Z",
      }),
    )

    expect(
      await screen.findByRole("button", { name: "Pin to top" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Archive" })).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Approve" }),
    ).not.toBeInTheDocument()
    expect(screen.getByText(/Published Dec 11, 2026/)).toBeInTheDocument()
  })

  it("shows Unpin for a featured approved idea", async () => {
    renderReview(
      makeDetail({ status: "APPROVED", isFeatured: true }),
    )

    expect(
      await screen.findByRole("button", { name: "Unpin" }),
    ).toBeInTheDocument()
    expect(screen.getByText("Pinned by the owner")).toBeInTheDocument()
  })

  it("shows no actions for rejected and archived ideas", async () => {
    renderReview(
      makeDetail({
        status: "REJECTED",
        rejectionReason: "Needs a clearer problem statement.",
      }),
    )

    expect(
      await screen.findByText(
        "No actions are available for Rejected ideas.",
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Needs a clearer problem statement."),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Approve" }),
    ).not.toBeInTheDocument()
  })

  it("shows no actions for an archived idea", async () => {
    renderReview(makeDetail({ status: "ARCHIVED" }))

    expect(
      await screen.findByText(
        "No actions are available for Archived ideas.",
      ),
    ).toBeInTheDocument()
  })

  it("approves a pending idea and shows the toast", async () => {
    let posts = 0
    let current = makeDetail()
    const user = userEvent.setup()
    renderReview(makeDetail(), [
      http.get("*/api/ideas/1", () => HttpResponse.json(current)),
      http.post("*/api/admin/ideas/1/approve", () => {
        posts += 1
        current = makeDetail({
          status: "APPROVED",
          publishedAt: "2026-12-12T12:00:00.000Z",
        })
        return HttpResponse.json(current)
      }),
    ])

    await user.click(await screen.findByRole("button", { name: "Approve" }))

    await waitFor(() =>
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith(
        "Idea approved and published.",
      ),
    )
    expect(posts).toBe(1)
    expect(
      await screen.findByRole("button", { name: "Pin to top" }),
    ).toBeInTheDocument()
  })

  it("requires a reason to reject and sends it trimmed", async () => {
    const bodies: unknown[] = []
    server.use(
      http.post("*/api/admin/ideas/1/reject", async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(
          makeDetail({ status: "REJECTED", rejectionReason: "Not ready yet." }),
        )
      }),
    )
    const user = userEvent.setup()
    renderReview(makeDetail())

    await user.click(await screen.findByRole("button", { name: "Reject" }))
    const dialog = await screen.findByRole("dialog")
    const confirm = within(dialog).getByRole("button", { name: "Reject idea" })
    expect(confirm).toBeDisabled()

    await user.type(
      within(dialog).getByLabelText("Reason"),
      "  Not ready yet.  ",
    )
    expect(confirm).toBeEnabled()
    await user.click(confirm)

    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toEqual({ reason: "Not ready yet." })
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Idea rejected.")
  })

  it("shows a 400 field error on the reject reason", async () => {
    server.use(
      http.post("*/api/admin/ideas/1/reject", () =>
        problem(400, "Validation failed", { reason: "Reason is required." }),
      ),
    )
    const user = userEvent.setup()
    renderReview(makeDetail())

    await user.click(await screen.findByRole("button", { name: "Reject" }))
    const dialog = await screen.findByRole("dialog")
    await user.type(within(dialog).getByLabelText("Reason"), "Needs work.")
    await user.click(within(dialog).getByRole("button", { name: "Reject idea" }))

    expect(
      await screen.findByText("Reason is required."),
    ).toBeInTheDocument()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("pins then unpins an approved idea", async () => {
    const calls: string[] = []
    let current = makeDetail({
      status: "APPROVED",
      publishedAt: "2026-12-11T12:00:00.000Z",
    })
    const user = userEvent.setup()
    renderReview(makeDetail(), [
      http.get("*/api/ideas/1", () => HttpResponse.json(current)),
      http.post("*/api/admin/ideas/1/pin", () => {
        calls.push("pin")
        current = { ...current, isFeatured: true }
        return HttpResponse.json(current)
      }),
      http.post("*/api/admin/ideas/1/unpin", () => {
        calls.push("unpin")
        current = { ...current, isFeatured: false }
        return HttpResponse.json(current)
      }),
    ])

    await user.click(await screen.findByRole("button", { name: "Pin to top" }))
    expect(
      await screen.findByRole("button", { name: "Unpin" }),
    ).toBeInTheDocument()
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith(
      "Idea pinned to the top of the feed.",
    )

    await user.click(screen.getByRole("button", { name: "Unpin" }))
    expect(
      await screen.findByRole("button", { name: "Pin to top" }),
    ).toBeInTheDocument()
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Idea unpinned.")
    expect(calls).toEqual(["pin", "unpin"])
  })

  it("archives after confirmation and Cancel sends nothing", async () => {
    let posts = 0
    let current = makeDetail({
      status: "APPROVED",
      publishedAt: "2026-12-11T12:00:00.000Z",
    })
    const user = userEvent.setup()
    renderReview(makeDetail(), [
      http.get("*/api/ideas/1", () => HttpResponse.json(current)),
      http.post("*/api/admin/ideas/1/archive", () => {
        posts += 1
        current = { ...current, status: "ARCHIVED" as const }
        return HttpResponse.json(current)
      }),
    ])

    await user.click(await screen.findByRole("button", { name: "Archive" }))
    let dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("heading", { name: "Archive this idea?" }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        "It will leave the public feed. Votes and comments are kept. This cannot be undone.",
      ),
    ).toBeInTheDocument()
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }))
    expect(posts).toBe(0)

    await user.click(screen.getByRole("button", { name: "Archive" }))
    dialog = await screen.findByRole("dialog")
    await user.click(
      within(dialog).getByRole("button", { name: "Archive idea" }),
    )

    await waitFor(() =>
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Idea archived."),
    )
    expect(posts).toBe(1)
    expect(
      await screen.findByText("No actions are available for Archived ideas."),
    ).toBeInTheDocument()
  })

  it("shows the changed-elsewhere toast and refetches on a 409", async () => {
    let gets = 0
    const user = userEvent.setup()
    renderReview(makeDetail(), [
      http.get("*/api/ideas/1", () => {
        gets += 1
        return HttpResponse.json(makeDetail())
      }),
      http.post("*/api/admin/ideas/1/approve", () =>
        problem(409, "Changed"),
      ),
    ])

    await user.click(await screen.findByRole("button", { name: "Approve" }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "This idea was changed by someone else. Refreshing.",
      ),
    )
    await waitFor(() => expect(gets).toBeGreaterThan(1))
  })

  it("navigates to /admin on a 404 decision error", async () => {
    server.use(
      http.post("*/api/admin/ideas/1/approve", () =>
        problem(404, "Not found"),
      ),
      http.get("*/api/admin/stats", () =>
        HttpResponse.json({
          pendingIdeas: 0,
          publishedIdeas: 0,
          members: 0,
          totalVotes: 0,
        }),
      ),
      http.get("*/api/admin/ideas", () =>
        HttpResponse.json({
          content: [],
          page: 0,
          size: 10,
          totalElements: 0,
          totalPages: 0,
        }),
      ),
    )
    const user = userEvent.setup()
    const router = renderReview(makeDetail())

    await user.click(await screen.findByRole("button", { name: "Approve" }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "This idea no longer exists.",
      ),
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/admin"),
    )
  })

  it("disables all action buttons while a decision is in flight", async () => {
    server.use(
      http.post("*/api/admin/ideas/1/approve", async () => {
        await delay(150)
        return HttpResponse.json(
          makeDetail({ status: "APPROVED", publishedAt: "2026-12-12T12:00:00.000Z" }),
        )
      }),
    )
    const user = userEvent.setup()
    renderReview(makeDetail())

    await user.click(await screen.findByRole("button", { name: "Approve" }))

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reject" })).toBeDisabled(),
    )
  })

  it("deletes a comment from the moderation list", async () => {
    let deleted = false
    const user = userEvent.setup()
    renderReview(makeDetail(), [
      http.get("*/api/ideas/1/comments", () =>
        HttpResponse.json({
          content: deleted
            ? []
            : [
                {
                  id: 11,
                  content: "Great idea!",
                  author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
                  createdAt: "2026-12-11T12:00:00.000Z",
                  updatedAt: "2026-12-11T12:00:00.000Z",
                },
              ],
          page: 0,
          size: 10,
          totalElements: deleted ? 0 : 1,
          totalPages: deleted ? 0 : 1,
        }),
      ),
      http.delete("*/api/comments/11", () => {
        deleted = true
        return new HttpResponse(null, { status: 204 })
      }),
    ])

    await user.click(await screen.findByRole("button", { name: "Delete" }))
    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("heading", { name: "Delete this comment?" }),
    ).toBeInTheDocument()
    await user.click(within(dialog).getByRole("button", { name: "Delete" }))

    await waitFor(() =>
      expect(screen.queryByText("Great idea!")).not.toBeInTheDocument(),
    )
    expect(screen.getByText("No comments on this idea.")).toBeInTheDocument()
  })

  it("shows not found on a 404 detail", async () => {
    renderReview(
      makeDetail(),
      [http.get("*/api/ideas/1", () => problem(404, "Not found"))],
    )

    expect(
      await screen.findByRole(
        "heading",
        { name: "404 — Page not found" },
      ),
    ).toBeInTheDocument()
  })

  it(
    "shows the error state with retry on a 500 detail",
    async () => {
      let failing = true
      renderReview(makeDetail(), [
        http.get("*/api/ideas/1", () =>
          failing
            ? problem(500, "Boom")
            : HttpResponse.json(makeDetail()),
        ),
      ])
      const user = userEvent.setup()

      expect(
        await screen.findByRole(
          "button",
          { name: "Try again" },
        ),
      ).toBeInTheDocument()

      failing = false
      await user.click(screen.getByRole("button", { name: "Try again" }))

      expect(
        await screen.findByRole("button", { name: "Approve" }),
      ).toBeInTheDocument()
    },
  )
})
