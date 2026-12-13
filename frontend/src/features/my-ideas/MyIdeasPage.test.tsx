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
import type { MyIdeaSummary } from "@/features/my-ideas/useMyIdeas"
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

function makeMyIdea(overrides: Partial<MyIdeaSummary> = {}): MyIdeaSummary {
  return {
    id: 1,
    title: "Repair cafe",
    category: "COMMUNITY",
    status: "PENDING",
    createdAt: "2026-12-10T12:00:00.000Z",
    publishedAt: undefined,
    voteCount: 0,
    commentCount: 0,
    ...overrides,
  }
}

const PENDING_IDEA = makeMyIdea({ id: 1, title: "Pending idea" })
const REJECTED_IDEA = makeMyIdea({
  id: 2,
  title: "Rejected idea",
  status: "REJECTED",
  rejectionReason: "Needs a clearer problem statement.",
})
const APPROVED_IDEA = makeMyIdea({
  id: 3,
  title: "Approved idea",
  status: "APPROVED",
  publishedAt: "2026-12-11T12:00:00.000Z",
  voteCount: 1,
  commentCount: 1,
})
const ARCHIVED_IDEA = makeMyIdea({
  id: 4,
  title: "Archived idea",
  status: "ARCHIVED",
  publishedAt: "2026-12-01T12:00:00.000Z",
})

function myIdeasHandler(
  getIdeas: () => MyIdeaSummary[],
  onRequest?: (url: URL) => void,
) {
  return http.get("*/api/me/ideas", ({ request }) => {
    const url = new URL(request.url)
    onRequest?.(url)
    const status = url.searchParams.get("status")
    const filtered = status
      ? getIdeas().filter((idea) => idea.status === status)
      : getIdeas()
    return HttpResponse.json({
      content: filtered,
      page: 0,
      size: 10,
      totalElements: filtered.length,
      totalPages: filtered.length > 0 ? 1 : 0,
    })
  })
}

function renderMyIdeas(path = "/my-ideas", user: UserDto | null = MEMBER) {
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

function cardFor(title: string) {
  const heading = screen.getByRole("heading", { name: title })
  const article = heading.closest("article")
  if (!article) {
    throw new Error(`No card found for ${title}`)
  }
  return within(article)
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("MyIdeasPage", () => {
  it("requests page=0&size=10 with no status first", async () => {
    const urls: URL[] = []
    server.use(
      myIdeasHandler(
        () => [PENDING_IDEA],
        (url) => urls.push(url),
      ),
    )
    renderMyIdeas()

    await screen.findByRole("heading", { name: "Pending idea" })
    expect(urls).toHaveLength(1)
    expect(urls[0].searchParams.get("page")).toBe("0")
    expect(urls[0].searchParams.get("size")).toBe("10")
    expect(urls[0].searchParams.has("status")).toBe(false)
  })

  it("sends the status, updates the URL and aria-pressed on pill click", async () => {
    const urls: URL[] = []
    server.use(
      myIdeasHandler(
        () => [PENDING_IDEA, APPROVED_IDEA],
        (url) => urls.push(url),
      ),
    )
    const user = userEvent.setup()
    const router = renderMyIdeas()
    await screen.findByRole("heading", { name: "Pending idea" })

    await user.click(screen.getByRole("button", { name: "Pending" }))

    await waitFor(() =>
      expect(router.state.location.search).toContain("status=PENDING"),
    )
    expect(
      urls.some((url) => url.searchParams.get("status") === "PENDING"),
    ).toBe(true)
    expect(screen.getByRole("button", { name: "Pending" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute(
      "aria-pressed",
      "false",
    )
    expect(
      screen.queryByRole("heading", { name: "Approved idea" }),
    ).not.toBeInTheDocument()
  })

  it("shows the bare empty state without a filter", async () => {
    server.use(myIdeasHandler(() => []))
    renderMyIdeas()

    expect(
      await screen.findByRole("heading", {
        name: "You haven't proposed any ideas yet.",
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Share your first idea with the community."),
    ).toBeInTheDocument()
    const proposeLinks = screen.getAllByRole("link", {
      name: "Propose an idea",
    })
    expect(
      proposeLinks.some(
        (link) => link.getAttribute("href") === "/ideas/new",
      ),
    ).toBe(true)
  })

  it("shows the filtered empty state and Show all clears it", async () => {
    server.use(myIdeasHandler(() => [PENDING_IDEA]))
    const user = userEvent.setup()
    const router = renderMyIdeas()
    await screen.findByRole("heading", { name: "Pending idea" })

    await user.click(screen.getByRole("button", { name: "Archived" }))

    expect(
      await screen.findByRole("heading", {
        name: "No ideas with this status.",
      }),
    ).toBeInTheDocument()
    expect(router.state.location.search).toContain("status=ARCHIVED")

    await user.click(screen.getByRole("button", { name: "Show all" }))

    expect(
      await screen.findByRole("heading", { name: "Pending idea" }),
    ).toBeInTheDocument()
    expect(router.state.location.search).toBe("")
  })

  it("shows the right badge and actions for each status", async () => {
    server.use(
      myIdeasHandler(() => [
        PENDING_IDEA,
        REJECTED_IDEA,
        APPROVED_IDEA,
        ARCHIVED_IDEA,
      ]),
    )
    renderMyIdeas()
    await screen.findByRole("heading", { name: "Pending idea" })

    const pending = cardFor("Pending idea")
    expect(pending.getByText("Pending")).toBeInTheDocument()
    expect(pending.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/my-ideas/1/edit",
    )
    expect(pending.getByRole("button", { name: "Withdraw" })).toBeInTheDocument()
    expect(pending.getByText(/Submitted Dec 10, 2026/)).toBeInTheDocument()

    const rejected = cardFor("Rejected idea")
    expect(rejected.getByText("Rejected")).toBeInTheDocument()
    expect(rejected.getByText("Reason from the owner")).toBeInTheDocument()
    expect(
      rejected.getByText("Needs a clearer problem statement."),
    ).toBeInTheDocument()
    expect(
      rejected.getByRole("link", { name: "Edit and resubmit" }),
    ).toHaveAttribute("href", "/my-ideas/2/edit")
    expect(rejected.getByRole("button", { name: "Withdraw" })).toBeInTheDocument()

    const approved = cardFor("Approved idea")
    expect(approved.getByText("Approved")).toBeInTheDocument()
    expect(approved.getByText(/Published Dec 11, 2026/)).toBeInTheDocument()
    expect(approved.getByText(/1 vote/)).toBeInTheDocument()
    expect(approved.getByText(/1 comment/)).toBeInTheDocument()
    expect(approved.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/my-ideas/3/edit",
    )
    expect(
      approved.getByText("Editing sends it back for review."),
    ).toBeInTheDocument()
    expect(approved.getByRole("button", { name: "Withdraw" })).toBeInTheDocument()

    const archived = cardFor("Archived idea")
    expect(archived.getByText("Archived")).toBeInTheDocument()
    expect(archived.getByRole("link", { name: "View" })).toHaveAttribute(
      "href",
      "/ideas/4",
    )
    expect(archived.queryByRole("link", { name: /edit/i })).toBeNull()
    expect(archived.queryByRole("button", { name: "Withdraw" })).toBeNull()
  })

  it("links titles to the detail page and View to the detail page", async () => {
    server.use(myIdeasHandler(() => [PENDING_IDEA]))
    renderMyIdeas()

    expect(
      await screen.findByRole("link", { name: "Pending idea" }),
    ).toHaveAttribute("href", "/ideas/1")
    expect(cardFor("Pending idea").getByRole("link", { name: "View" })).toHaveAttribute(
      "href",
      "/ideas/1",
    )
  })

  it("withdraws a pending idea with the delete wording and toast", async () => {
    let ideas = [PENDING_IDEA, APPROVED_IDEA]
    let deleteRequests = 0
    server.use(
      myIdeasHandler(() => ideas),
      http.delete("*/api/ideas/1", () => {
        deleteRequests += 1
        ideas = ideas.filter((idea) => idea.id !== 1)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderMyIdeas()
    await screen.findByRole("heading", { name: "Pending idea" })

    await user.click(cardFor("Pending idea").getByRole("button", { name: "Withdraw" }))

    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("heading", { name: "Delete this idea?" }),
    ).toBeInTheDocument()
    expect(within(dialog).getByText("This cannot be undone.")).toBeInTheDocument()

    await user.click(within(dialog).getByRole("button", { name: "Delete idea" }))

    await waitFor(() =>
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Idea deleted."),
    )
    expect(deleteRequests).toBe(1)
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Pending idea" }),
      ).not.toBeInTheDocument(),
    )
  })

  it("withdraws an approved idea with the archive wording and toast", async () => {
    let ideas = [APPROVED_IDEA]
    server.use(
      myIdeasHandler(() => ideas),
      http.delete("*/api/ideas/3", () => {
        ideas = ideas.map((idea) =>
          idea.id === 3 ? { ...idea, status: "ARCHIVED" as const } : idea,
        )
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderMyIdeas()
    await screen.findByRole("heading", { name: "Approved idea" })

    await user.click(cardFor("Approved idea").getByRole("button", { name: "Withdraw" }))

    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("heading", { name: "Withdraw this idea?" }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        "It will leave the public feed and be archived. Votes and comments are kept.",
      ),
    ).toBeInTheDocument()

    await user.click(within(dialog).getByRole("button", { name: "Withdraw idea" }))

    await waitFor(() =>
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith(
        "Idea withdrawn and archived.",
      ),
    )
    await waitFor(() =>
      expect(cardFor("Approved idea").getByText("Archived")).toBeInTheDocument(),
    )
  })

  it("shows the archived toast on a 409 and refetches", async () => {
    let getRequests = 0
    server.use(
      myIdeasHandler(
        () => [APPROVED_IDEA],
        () => {
          getRequests += 1
        },
      ),
      http.delete("*/api/ideas/3", () => problem(409, "Already archived")),
    )
    const user = userEvent.setup()
    renderMyIdeas()
    await screen.findByRole("heading", { name: "Approved idea" })
    const getsBefore = getRequests

    await user.click(cardFor("Approved idea").getByRole("button", { name: "Withdraw" }))
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: "Withdraw idea" }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "This idea is already archived.",
      ),
    )
    await waitFor(() => expect(getRequests).toBeGreaterThan(getsBefore))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("shows the no-longer-exists toast on a 404", async () => {
    server.use(
      myIdeasHandler(() => [PENDING_IDEA]),
      http.delete("*/api/ideas/1", () => problem(404, "Not found")),
    )
    const user = userEvent.setup()
    renderMyIdeas()
    await screen.findByRole("heading", { name: "Pending idea" })

    await user.click(cardFor("Pending idea").getByRole("button", { name: "Withdraw" }))
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: "Delete idea" }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "This idea no longer exists.",
      ),
    )
  })

  it("keeps the dialog open with buttons enabled again on a 500", async () => {
    server.use(
      myIdeasHandler(() => [PENDING_IDEA]),
      http.delete("*/api/ideas/1", async () => {
        await delay(80)
        return problem(500, "Boom")
      }),
    )
    const user = userEvent.setup()
    renderMyIdeas()
    await screen.findByRole("heading", { name: "Pending idea" })

    await user.click(cardFor("Pending idea").getByRole("button", { name: "Withdraw" }))
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: "Delete idea" }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Could not remove the idea. Please try again.",
      ),
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete idea",
      }),
    ).toBeEnabled()
  })

  it("closes the dialog on Cancel without a request", async () => {
    let deleteRequests = 0
    server.use(
      myIdeasHandler(() => [PENDING_IDEA]),
      http.delete("*/api/ideas/1", () => {
        deleteRequests += 1
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderMyIdeas()
    await screen.findByRole("heading", { name: "Pending idea" })

    await user.click(cardFor("Pending idea").getByRole("button", { name: "Withdraw" }))
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    )
    expect(deleteRequests).toBe(0)
  })

  it("shows the error state and retries", async () => {
    let failing = true
    server.use(
      http.get("*/api/me/ideas", () =>
        failing
          ? problem(400, "Bad request")
          : HttpResponse.json({
              content: [PENDING_IDEA],
              page: 0,
              size: 10,
              totalElements: 1,
              totalPages: 1,
            }),
      ),
    )
    const user = userEvent.setup()
    renderMyIdeas()

    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeInTheDocument()

    failing = false
    await user.click(screen.getByRole("button", { name: "Try again" }))

    expect(
      await screen.findByRole("heading", { name: "Pending idea" }),
    ).toBeInTheDocument()
  })

  it("redirects a visitor to login", async () => {
    const router = renderMyIdeas("/my-ideas", null)

    expect(
      await screen.findByRole("heading", { name: "Welcome back." }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    )
    expect(router.state.location.search).toBe("?next=%2Fmy-ideas")
  })
})
