import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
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

const OWNER: UserDto = {
  id: 42,
  username: "mehdi",
  email: "mehdi@example.com",
  fullName: "Bouchachi Mehdi",
  role: "MEMBER",
}

const OTHER: UserDto = {
  id: 7,
  username: "samir",
  email: "samir@example.com",
  fullName: "Samir Bellkacem",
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
    title: "Repair cafe",
    description: "A monthly cafe where students fix broken items together.",
    category: "COMMUNITY",
    status: "PENDING",
    author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
    createdAt: "2026-12-10T12:00:00.000Z",
    updatedAt: "2026-12-10T12:00:00.000Z",
    voteCount: 0,
    commentCount: 0,
    isFeatured: false,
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

function renderEdit(
  user: UserDto | null,
  detail: IdeaDetail,
  path = "/my-ideas/1/edit",
  detailHandler?: ReturnType<typeof http.get>,
) {
  server.use(
    meHandler(user),
    detailHandler ?? http.get("*/api/ideas/1", () => HttpResponse.json(detail)),
    http.get("*/api/me/ideas", () =>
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

describe("EditIdeaPage", () => {
  it("prefills the PENDING form with its subtitle and label", async () => {
    renderEdit(OWNER, makeDetail())

    expect(await screen.findByLabelText("Idea title")).toHaveValue("Repair cafe")
    expect(screen.getByLabelText("Description")).toHaveValue(
      "A monthly cafe where students fix broken items together.",
    )
    expect(screen.getByLabelText("Category")).toHaveTextContent("Community")
    expect(
      screen.getByText("It is still waiting for review. Saving keeps it pending."),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /save changes/i }),
    ).toBeInTheDocument()
    expect(
      screen.queryByText("Reason from the owner"),
    ).not.toBeInTheDocument()
  })

  it("shows the reason box and resubmit wording for REJECTED", async () => {
    renderEdit(
      OWNER,
      makeDetail({
        status: "REJECTED",
        rejectionReason: "Needs a clearer problem statement.",
      }),
    )

    expect(await screen.findByLabelText("Idea title")).toHaveValue("Repair cafe")
    expect(
      screen.getByText("Address the owner's feedback, then send it again."),
    ).toBeInTheDocument()
    expect(screen.getByText("Reason from the owner")).toBeInTheDocument()
    expect(
      screen.getByText("Needs a clearer problem statement."),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Saving sends it back for review."),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /resubmit idea/i }),
    ).toBeEnabled()
  })

  it("shows the warning notice for APPROVED", async () => {
    renderEdit(
      OWNER,
      makeDetail({ status: "APPROVED", publishedAt: "2026-12-11T12:00:00.000Z" }),
    )

    expect(await screen.findByLabelText("Idea title")).toHaveValue("Repair cafe")
    expect(screen.getByText("This idea is published.")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Saving your changes sends this idea back for review. It will leave the public feed until the owner approves it again.",
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /save and resubmit/i }),
    ).toBeInTheDocument()
  })

  it("shows the can't-be-edited card for ARCHIVED and no form", async () => {
    renderEdit(OWNER, makeDetail({ status: "ARCHIVED" }))

    expect(
      await screen.findByRole("heading", {
        name: "Archived ideas can't be edited.",
      }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText("Idea title")).toBeNull()
    expect(
      screen.getByRole("link", { name: /back to my ideas/i }),
    ).toHaveAttribute("href", "/my-ideas")
  })

  it("redirects a visitor to login", async () => {
    const router = renderEdit(null, makeDetail())

    expect(
      await screen.findByRole("heading", { name: "Welcome back." }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    )
    expect(router.state.location.search).toBe("?next=%2Fmy-ideas%2F1%2Fedit")
  })

  it("shows not found to a member who does not own the idea", async () => {
    renderEdit(OTHER, makeDetail())

    expect(
      await screen.findByRole("heading", { name: "404 — Page not found" }),
    ).toBeInTheDocument()
  })

  it("shows not found to an admin who is not the owner", async () => {
    renderEdit(ADMIN, makeDetail())

    expect(
      await screen.findByRole("heading", { name: "404 — Page not found" }),
    ).toBeInTheDocument()
  })

  it("shows not found on a 404", async () => {
    renderEdit(
      OWNER,
      makeDetail(),
      "/my-ideas/1/edit",
      http.get("*/api/ideas/1", () => problem(404, "Not found")),
    )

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
      const user = userEvent.setup()
      renderEdit(
        OWNER,
        makeDetail(),
        "/my-ideas/1/edit",
        http.get("*/api/ideas/1", () =>
          failing ? problem(500, "Boom") : HttpResponse.json(makeDetail()),
        ),
      )

      expect(
        await screen.findByRole(
          "button",
          { name: "Try again" },
          { timeout: 15000 },
        ),
      ).toBeInTheDocument()

      failing = false
      await user.click(screen.getByRole("button", { name: "Try again" }))

      expect(await screen.findByLabelText("Idea title")).toHaveValue(
        "Repair cafe",
      )
    },
    30000,
  )

  it("PENDING: Save stays disabled until a change, then saves trimmed values", async () => {
    const bodies: unknown[] = []
    server.use(
      http.put("*/api/ideas/1", async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(
          makeDetail({ title: "Repair cafe weekly" }),
        )
      }),
    )
    const user = userEvent.setup()
    const router = renderEdit(OWNER, makeDetail())

    await screen.findByLabelText("Idea title")
    const save = screen.getByRole("button", { name: /save changes/i })
    expect(save).toBeDisabled()

    const title = screen.getByLabelText("Idea title")
    await user.clear(title)
    await user.type(title, "  Repair cafe weekly  ")
    expect(save).toBeEnabled()

    await user.click(save)

    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toEqual({
      title: "Repair cafe weekly",
      description: "A monthly cafe where students fix broken items together.",
      category: "COMMUNITY",
    })
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Changes saved.")
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/my-ideas"),
    )
  })

  it("REJECTED: resubmits with no changes", async () => {
    let putRequests = 0
    server.use(
      http.put("*/api/ideas/1", () => {
        putRequests += 1
        return HttpResponse.json(makeDetail({ status: "PENDING" }))
      }),
    )
    const user = userEvent.setup()
    const router = renderEdit(
      OWNER,
      makeDetail({ status: "REJECTED", rejectionReason: "Needs work." }),
    )

    await screen.findByLabelText("Idea title")
    await user.click(screen.getByRole("button", { name: /resubmit idea/i }))

    await waitFor(() => expect(putRequests).toBe(1))
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith(
      "Idea resubmitted for review.",
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/my-ideas"),
    )
  })

  it("APPROVED: Cancel in the dialog sends nothing", async () => {
    let putRequests = 0
    server.use(
      http.put("*/api/ideas/1", () => {
        putRequests += 1
        return HttpResponse.json(makeDetail({ status: "PENDING" }))
      }),
    )
    const user = userEvent.setup()
    renderEdit(
      OWNER,
      makeDetail({
        status: "APPROVED",
        publishedAt: "2026-12-11T12:00:00.000Z",
      }),
    )

    await screen.findByLabelText("Idea title")
    await user.type(screen.getByLabelText("Idea title"), "!")
    await user.click(
      screen.getByRole("button", { name: /save and resubmit/i }),
    )

    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("heading", {
        name: "Send this idea back for review?",
      }),
    ).toBeInTheDocument()
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    )
    expect(putRequests).toBe(0)
  })

  it("APPROVED: Confirm sends the PUT, toasts, navigates and the feed no longer lists it", async () => {
    let published = true
    server.use(
      http.get("*/api/ideas", () =>
        HttpResponse.json({
          content: published
            ? [
                {
                  id: 1,
                  title: "Repair cafe",
                  excerpt: "A monthly cafe.",
                  category: "COMMUNITY",
                  author: { id: 42, username: "mehdi", fullName: "Bouchachi Mehdi" },
                  publishedAt: "2026-12-11T12:00:00.000Z",
                  voteCount: 0,
                  commentCount: 0,
                  isFeatured: false,
                  hasVoted: false,
                },
              ]
            : [],
          page: 0,
          size: 10,
          totalElements: published ? 1 : 0,
          totalPages: published ? 1 : 0,
        }),
      ),
      http.put("*/api/ideas/1", () => {
        published = false
        return HttpResponse.json(makeDetail({ status: "PENDING" }))
      }),
    )
    const user = userEvent.setup()
    const router = renderEdit(
      OWNER,
      makeDetail({
        status: "APPROVED",
        publishedAt: "2026-12-11T12:00:00.000Z",
      }),
    )

    await screen.findByLabelText("Idea title")
    await user.type(screen.getByLabelText("Idea title"), "!")
    await user.click(
      screen.getByRole("button", { name: /save and resubmit/i }),
    )
    const dialog = await screen.findByRole("dialog")
    await user.click(
      within(dialog).getByRole("button", { name: "Save and resubmit" }),
    )

    await waitFor(() =>
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith(
        "Idea resubmitted for review.",
      ),
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/my-ideas"),
    )

    await user.click(screen.getByRole("link", { name: "Feed" }))
    expect(
      await screen.findByRole("heading", { name: "Community ideas" }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByText("Repair cafe")).not.toBeInTheDocument(),
    )
  })

  it("shows 400 field errors on the right fields", async () => {
    server.use(
      http.put("*/api/ideas/1", () =>
        problem(400, "Validation failed", { title: "Title is taken." }),
      ),
    )
    const user = userEvent.setup()
    renderEdit(OWNER, makeDetail())

    await screen.findByLabelText("Idea title")
    await user.type(screen.getByLabelText("Idea title"), "!")
    await user.click(screen.getByRole("button", { name: /save changes/i }))

    expect(await screen.findByText("Title is taken.")).toBeInTheDocument()
    expect(screen.getByLabelText("Idea title")).toHaveAttribute(
      "aria-invalid",
      "true",
    )
  })

  it("shows the archived toast on a 409", async () => {
    server.use(
      http.put("*/api/ideas/1", () => problem(409, "Archived")),
    )
    const user = userEvent.setup()
    renderEdit(OWNER, makeDetail())

    await screen.findByLabelText("Idea title")
    await user.type(screen.getByLabelText("Idea title"), "!")
    await user.click(screen.getByRole("button", { name: /save changes/i }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "This idea is archived and can't be edited.",
      ),
    )
  })

  it("shows the no-longer-exists toast and navigates on a 404", async () => {
    server.use(
      http.put("*/api/ideas/1", () => problem(404, "Not found")),
    )
    const user = userEvent.setup()
    const router = renderEdit(OWNER, makeDetail())

    await screen.findByLabelText("Idea title")
    await user.type(screen.getByLabelText("Idea title"), "!")
    await user.click(screen.getByRole("button", { name: /save changes/i }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "This idea no longer exists.",
      ),
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/my-ideas"),
    )
  })

  it("keeps the approved dialog open with the generic toast on a 500", async () => {
    server.use(
      http.put("*/api/ideas/1", async () => {
        await delay(100)
        return problem(500, "Boom")
      }),
    )
    const user = userEvent.setup()
    renderEdit(
      OWNER,
      makeDetail({
        status: "APPROVED",
        publishedAt: "2026-12-11T12:00:00.000Z",
      }),
    )

    await screen.findByLabelText("Idea title")
    const title = screen.getByLabelText("Idea title")
    await user.type(title, "!")
    await user.click(
      screen.getByRole("button", { name: /save and resubmit/i }),
    )
    const dialog = await screen.findByRole("dialog")
    await user.click(
      within(dialog).getByRole("button", { name: "Save and resubmit" }),
    )

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Could not save your idea. Please try again.",
      ),
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Save and resubmit",
      }),
    ).toBeEnabled()
    expect(title).toHaveValue("Repair cafe!")
  })

  it("is reached from the Edit link on /my-ideas", async () => {
    server.use(
      meHandler(OWNER),
      http.get("*/api/ideas/1", () => HttpResponse.json(makeDetail())),
      http.get("*/api/me/ideas", () =>
        HttpResponse.json({
          content: [makeDetail()],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
        }),
      ),
    )
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/my-ideas"],
    })
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )

    await user.click(
      await screen.findByRole("link", { name: "Edit" }),
    )

    expect(
      await screen.findByRole("heading", { name: "Edit your idea" }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/my-ideas/1/edit")
  })

  it("is reached from the Edit idea link on the detail page", async () => {
    server.use(
      meHandler(OWNER),
      http.get("*/api/ideas/1", () => HttpResponse.json(makeDetail())),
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
      initialEntries: ["/ideas/1"],
    })
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )

    await user.click(
      await screen.findByRole("link", { name: /edit idea/i }),
    )

    expect(
      await screen.findByRole("heading", { name: "Edit your idea" }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/my-ideas/1/edit")
  })
})
