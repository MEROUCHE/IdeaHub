import { QueryClient } from "@tanstack/react-query"
import { cleanup, waitFor } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { createMemoryRouter } from "react-router"
import { toast } from "sonner"
import { afterEach, describe, expect, it, vi } from "vitest"
import { get } from "@/api/client"
import {
  FORBIDDEN_TOAST_ID,
  installSessionHandlers,
  SESSION_EXPIRED_TOAST_ID,
} from "@/api/session"
import { authKeys } from "@/features/auth/keys"
import { server } from "@/test/server"

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const USER = {
  id: 1,
  username: "mehdi",
  email: "mehdi@example.com",
  fullName: "Bouchachi Mehdi",
  role: "MEMBER",
}

function problem(status: number, detail: string) {
  return HttpResponse.json(
    { status, title: "Error", detail },
    { status },
  )
}

function setup(initialPath = "/profile") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(authKeys.me, USER)
  const router = createMemoryRouter(
    [{ path: "*", element: null }],
    { initialEntries: [initialPath] },
  )
  installSessionHandlers(queryClient, router)
  return { queryClient, router }
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("installSessionHandlers", () => {
  it("clears the user, toasts once and redirects on a non-auth 401", async () => {
    server.use(http.get("*/api/ideas", () => problem(401, "Expired")))
    const { queryClient, router } = setup("/profile")

    await expect(
      queryClient.fetchQuery({ queryKey: ["ideas"], queryFn: () => get("/ideas") }),
    ).rejects.toMatchObject({ status: 401 })

    expect(queryClient.getQueryData(authKeys.me)).toBeNull()
    expect(vi.mocked(toast.error)).toHaveBeenCalledTimes(1)
    expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
      "Your session has expired. Please log in again.",
      { id: SESSION_EXPIRED_TOAST_ID },
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    )
    expect(router.state.location.search).toBe("?next=%2Fprofile")
  })

  it("does not redirect or toast on a 401 from /auth/me", async () => {
    server.use(http.get("*/api/auth/me", () => problem(401, "Not authenticated")))
    const { queryClient, router } = setup("/profile")

    await expect(
      queryClient.fetchQuery({
        queryKey: ["me-direct"],
        queryFn: () => get("/auth/me"),
      }),
    ).rejects.toMatchObject({ status: 401 })

    expect(queryClient.getQueryData(authKeys.me)).toEqual(USER)
    expect(vi.mocked(toast.error)).not.toHaveBeenCalled()
    expect(router.state.location.pathname).toBe("/profile")
  })

  it("shows the permission toast on 403 without redirecting", async () => {
    server.use(
      http.get("*/api/admin/stats", () => problem(403, "Forbidden")),
    )
    const { queryClient, router } = setup("/admin")

    await expect(
      queryClient.fetchQuery({
        queryKey: ["stats"],
        queryFn: () => get("/admin/stats"),
      }),
    ).rejects.toMatchObject({ status: 403 })

    expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
      "You do not have permission to do that.",
      { id: FORBIDDEN_TOAST_ID },
    )
    expect(queryClient.getQueryData(authKeys.me)).toEqual(USER)
    expect(router.state.location.pathname).toBe("/admin")
  })
})
