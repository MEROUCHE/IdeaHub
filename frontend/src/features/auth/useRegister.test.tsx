import { act, renderHook } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"
import { ApiError } from "@/api/client"
import { useRegister } from "@/features/auth/useRegister"
import { server } from "@/test/server"
import { createQueryWrapper } from "@/test/queryWrapper"

const VALUES = {
  username: "amina",
  email: "amina@example.com",
  password: "password123",
}

describe("useRegister", () => {
  it("exposes the error map on 400", async () => {
    server.use(
      http.post("*/api/auth/register", () =>
        HttpResponse.json(
          {
            status: 400,
            title: "Bad request",
            detail: "Validation failed",
            errors: { email: "Enter a valid email address." },
          },
          { status: 400 },
        ),
      ),
    )
    const { wrapper } = createQueryWrapper()
    const { result } = renderHook(() => useRegister(), { wrapper })

    let caught: unknown
    await act(async () => {
      try {
        await result.current.mutateAsync(VALUES)
      } catch (error) {
        caught = error
      }
    })

    expect(caught).toBeInstanceOf(ApiError)
    if (caught instanceof ApiError) {
      expect(caught.status).toBe(400)
      expect(caught.errors).toEqual({
        email: "Enter a valid email address.",
      })
    }
  })

  it("exposes a 409 error on duplicate username or email", async () => {
    server.use(
      http.post("*/api/auth/register", () =>
        HttpResponse.json(
          {
            status: 409,
            title: "Conflict",
            detail: "Username already exists.",
          },
          { status: 409 },
        ),
      ),
    )
    const { wrapper } = createQueryWrapper()
    const { result } = renderHook(() => useRegister(), { wrapper })

    let caught: unknown
    await act(async () => {
      try {
        await result.current.mutateAsync(VALUES)
      } catch (error) {
        caught = error
      }
    })

    expect(caught).toBeInstanceOf(ApiError)
    if (caught instanceof ApiError) {
      expect(caught.status).toBe(409)
      expect(caught.detail).toBe("Username already exists.")
    }
  })
})
