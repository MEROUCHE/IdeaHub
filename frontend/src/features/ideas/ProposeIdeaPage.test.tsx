import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { delay, http, HttpResponse } from "msw"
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

const MEMBER: UserDto = {
  id: 42,
  username: "mehdi",
  email: "mehdi@example.com",
  fullName: "Bouchachi Mehdi",
  role: "MEMBER",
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

function renderPropose(path = "/ideas/new", user: UserDto | null = MEMBER) {
  server.use(meHandler(user))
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

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(
    await screen.findByLabelText("Idea title"),
    "  Repair cafe  ",
  )
  await user.click(screen.getByLabelText("Category"))
  await user.click(
    await screen.findByRole("option", { name: "Community" }),
  )
  await user.type(
    screen.getByLabelText("Description"),
    "A monthly cafe where students fix broken items together.",
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("ProposeIdeaPage", () => {
  it("shows both counters updating while typing", async () => {
    const user = userEvent.setup()
    renderPropose()

    const title = await screen.findByLabelText("Idea title")
    expect(screen.getByText("0/120 characters")).toBeInTheDocument()
    await user.type(title, "abc")
    expect(screen.getByText("3/120 characters")).toBeInTheDocument()

    const description = screen.getByLabelText("Description")
    await user.type(description, "hello")
    expect(screen.getByText("5/5000 characters")).toBeInTheDocument()
  })

  it("turns the title counter red over the limit", async () => {
    renderPropose()

    const title = await screen.findByLabelText("Idea title")
    fireEvent.change(title, { target: { value: "a".repeat(121) } })

    expect(screen.getByText("121/120 characters")).toHaveClass(
      "text-destructive",
    )
  })

  it("lists the five category labels in the select", async () => {
    const user = userEvent.setup()
    renderPropose()

    await user.click(await screen.findByLabelText("Category"))

    for (const label of [
      "Project",
      "Event",
      "Education",
      "Community",
      "Other",
    ]) {
      expect(
        await screen.findByRole("option", { name: label }),
      ).toBeInTheDocument()
    }
  })

  it("submits trimmed values, toasts and navigates to /my-ideas", async () => {
    const bodies: unknown[] = []
    server.use(
      http.post("*/api/ideas", async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(
          {
            id: 5,
            title: "Repair cafe",
            description:
              "A monthly cafe where students fix broken items together.",
            category: "COMMUNITY",
            status: "PENDING",
          },
          { status: 201 },
        )
      }),
    )
    const user = userEvent.setup()
    const router = renderPropose()

    await fillValidForm(user)
    await user.click(screen.getByRole("button", { name: /submit idea/i }))

    expect(
      await screen.findByRole("heading", { name: "My ideas" }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/my-ideas")
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith(
      "Idea submitted for review.",
    )
    expect(bodies[0]).toEqual({
      title: "Repair cafe",
      description: "A monthly cafe where students fix broken items together.",
      category: "COMMUNITY",
    })
  })

  it("disables fields and button while pending", async () => {
    server.use(
      http.post("*/api/ideas", async () => {
        await delay(150)
        return HttpResponse.json(
          {
            id: 5,
            title: "Repair cafe",
            description:
              "A monthly cafe where students fix broken items together.",
            category: "COMMUNITY",
            status: "PENDING",
          },
          { status: 201 },
        )
      }),
    )
    const user = userEvent.setup()
    renderPropose()

    await fillValidForm(user)
    await user.click(screen.getByRole("button", { name: /submit idea/i }))

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /submit idea/i }),
      ).toBeDisabled(),
    )
    expect(screen.getByLabelText("Idea title")).toBeDisabled()
    expect(screen.getByLabelText("Description")).toBeDisabled()
  })

  it("shows 400 field errors on the right fields", async () => {
    server.use(
      http.post("*/api/ideas", () =>
        HttpResponse.json(
          {
            status: 400,
            title: "Bad request",
            detail: "Validation failed",
            errors: {
              title: "Title is taken.",
              description: "Description is too short.",
            },
          },
          { status: 400 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderPropose()

    await fillValidForm(user)
    await user.click(screen.getByRole("button", { name: /submit idea/i }))

    expect(await screen.findByText("Title is taken.")).toBeInTheDocument()
    expect(screen.getByText("Description is too short.")).toBeInTheDocument()
    expect(screen.getByLabelText("Idea title")).toHaveAttribute(
      "aria-invalid",
      "true",
    )
  })

  it("shows the generic toast on a 500 and keeps the typed text", async () => {
    server.use(
      http.post("*/api/ideas", () =>
        HttpResponse.json(
          { status: 500, title: "Server error", detail: "Boom" },
          { status: 500 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderPropose()

    await fillValidForm(user)
    await user.click(screen.getByRole("button", { name: /submit idea/i }))

    await waitFor(() =>
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Could not submit your idea. Please try again.",
      ),
    )
    expect(screen.getByLabelText("Idea title")).toHaveValue("  Repair cafe  ")
  })

  it("points Cancel and the back link to /my-ideas", async () => {
    renderPropose()

    expect(
      await screen.findByRole("link", { name: "Cancel" }),
    ).toHaveAttribute("href", "/my-ideas")
    const backLinks = screen.getAllByRole("link", { name: "My ideas" })
    expect(
      backLinks.some(
        (link) => link.getAttribute("href") === "/my-ideas",
      ),
    ).toBe(true)
  })

  it("redirects a visitor to login", async () => {
    const router = renderPropose("/ideas/new", null)

    expect(
      await screen.findByRole("heading", { name: "Welcome back." }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    )
    expect(router.state.location.search).toBe("?next=%2Fideas%2Fnew")
  })
})
