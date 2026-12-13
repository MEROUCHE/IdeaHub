import { act, renderHook } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { toast } from "sonner"
import { describe, expect, it, vi } from "vitest"
import { authKeys } from "@/features/auth/keys"
import { useLogout } from "@/features/auth/useLogout"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { server } from "@/test/server"
import { createQueryWrapper } from "@/test/queryWrapper"

vi.mock("sonner", () => ({
  toast: { success: vi.fn() },
}))

const USER: UserDto = {
  id: 1,
  username: "amina",
  email: "amina@example.com",
  fullName: "Amina Kaci",
  role: "MEMBER",
}

describe("useLogout", () => {
  it("clears the cache, sets me to null and shows the toast", async () => {
    server.use(
      http.post("*/api/auth/logout", () => new HttpResponse(null, { status: 204 })),
    )
    const { queryClient, wrapper } = createQueryWrapper()
    queryClient.setQueryData(authKeys.me, USER)
    queryClient.setQueryData(["ideas"], [{ id: 1 }])

    const { result } = renderHook(() => useLogout(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync()
    })

    expect(queryClient.getQueryData(["ideas"])).toBeUndefined()
    expect(queryClient.getQueryData(authKeys.me)).toBeNull()
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Signed out.")
  })
})
