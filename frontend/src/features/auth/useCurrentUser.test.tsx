import { renderHook, waitFor } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"
import { useCurrentUser, type UserDto } from "@/features/auth/useCurrentUser"
import { server } from "@/test/server"
import { createQueryWrapper } from "@/test/queryWrapper"

const USER: UserDto = {
  id: 1,
  username: "amina",
  email: "amina@example.com",
  fullName: "Amina Kaci",
  role: "MEMBER",
}

describe("useCurrentUser", () => {
  it("returns the user on 200", async () => {
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(USER)),
    )
    const { wrapper } = createQueryWrapper()
    const { result } = renderHook(() => useCurrentUser(), { wrapper })

    await waitFor(() => expect(result.current.user).not.toBeNull())

    expect(result.current.user).toEqual(USER)
    expect(result.current.isError).toBe(false)
    expect(result.current.isLoading).toBe(false)
  })

  it("returns null without an error on 401", async () => {
    server.use(
      http.get("*/api/auth/me", () =>
        HttpResponse.json(
          { status: 401, title: "Unauthorized", detail: "Not authenticated" },
          { status: 401 },
        ),
      ),
    )
    const { wrapper } = createQueryWrapper()
    const { result } = renderHook(() => useCurrentUser(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.user).toBeNull()
    expect(result.current.isError).toBe(false)
  })

  it("is in error state on 500", async () => {
    server.use(
      http.get("*/api/auth/me", () =>
        HttpResponse.json(
          { status: 500, title: "Server error", detail: "Boom" },
          { status: 500 },
        ),
      ),
    )
    const { wrapper } = createQueryWrapper()
    const { result } = renderHook(() => useCurrentUser(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.user).toBeNull()
  })
})
