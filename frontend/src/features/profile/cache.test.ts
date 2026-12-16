import { QueryClient } from "@tanstack/react-query"
import { describe, expect, it, vi } from "vitest"
import { authKeys } from "@/features/auth/keys"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { ideaKeys } from "@/features/ideas/keys"
import {
  invalidateProfileDependentQueries,
  removeAvatarFromCaches,
  updateProfileCaches,
} from "@/features/profile/cache"
import { profileKeys } from "@/features/profile/keys"
import type { ProfileDto } from "@/features/profile/useProfile"

const USER: UserDto = {
  id: 42,
  username: "old",
  email: "amina@example.com",
  fullName: "Old Name",
  role: "MEMBER",
  avatarUrl: "/api/users/42/avatar?v=1",
}

const PROFILE: ProfileDto = {
  id: 42,
  username: "amina",
  fullName: "Amina Kaci",
  bio: "Hello",
  avatarUrl: "/api/users/42/avatar?v=2",
}

describe("profile cache helpers", () => {
  it("updates the profile and auth caches together", () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(authKeys.me, USER)

    updateProfileCaches(queryClient, "42", PROFILE)

    expect(queryClient.getQueryData(profileKeys.me("42"))).toEqual(PROFILE)
    expect(queryClient.getQueryData(authKeys.me)).toEqual({
      ...USER,
      username: "amina",
      fullName: "Amina Kaci",
      avatarUrl: "/api/users/42/avatar?v=2",
    })
  })

  it("clears the avatar from both caches", () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(authKeys.me, USER)
    queryClient.setQueryData(profileKeys.me("42"), PROFILE)

    removeAvatarFromCaches(queryClient, "42")

    expect(queryClient.getQueryData(authKeys.me)).toEqual({
      ...USER,
      avatarUrl: undefined,
    })
    expect(queryClient.getQueryData(profileKeys.me("42"))).toEqual({
      ...PROFILE,
      avatarUrl: undefined,
    })
  })

  it("invalidates ideas, comments and members", () => {
    const queryClient = new QueryClient()
    const invalidate = vi.spyOn(queryClient, "invalidateQueries")

    invalidateProfileDependentQueries(queryClient)

    expect(invalidate).toHaveBeenCalledWith({ queryKey: ideaKeys.root })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["comments"] })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["members"] })
  })
})
