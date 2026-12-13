import { act, renderHook } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"
import { ApiError } from "@/api/client"
import { authKeys } from "@/features/auth/keys"
import { useLogin } from "@/features/auth/useLogin"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { server } from "@/test/server"
import { createQueryWrapper } from "@/test/queryWrapper"

const USER: UserDto = {
  id: 1,
  username: "amina",
  email: "amina@example.com",
  fullName: "Amina Kaci",
  role: "MEMBER",
}

describe("useLogin", () => {
  it("puts the returned user into the me cache on success", async () => {
    server.use(http.post("*/api/auth/login", () => HttpResponse.json(USER)))
    const { queryClient, wrapper } = createQueryWrapper()
    const { result } = renderHook(() => useLogin(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        identifier: "amina",
        password: "password123",
      })
    })

    expect(queryClient.getQueryData<UserDto>(authKeys.me)).toEqual(USER)
  })

  it("exposes an ApiError with status 401 on failure", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json(
          { status: 401, title: "Unauthorized", detail: "Invalid credentials" },
          { status: 401 },
        ),
      ),
    )
    const { queryClient, wrapper } = createQueryWrapper()
    const { result } = renderHook(() => useLogin(), { wrapper })

    let caught: unknown
    await act(async () => {
      try {
        await result.current.mutateAsync({
          identifier: "amina",
          password: "wrong-password",
        })
      } catch (error) {
        caught = error
      }
    })

    expect(caught).toBeInstanceOf(ApiError)
    if (caught instanceof ApiError) {
      expect(caught.status).toBe(401)
    }
    expect(queryClient.getQueryData(authKeys.me)).toBeUndefined()
  })
})
