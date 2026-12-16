import type { QueryClient } from "@tanstack/react-query"
import { authKeys } from "@/features/auth/keys"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { commentKeys } from "@/features/comments/keys"
import { ideaKeys, type ViewerId } from "@/features/ideas/keys"
import { memberKeys } from "@/features/members/keys"
import { profileKeys } from "@/features/profile/keys"
import type { ProfileDto } from "@/features/profile/useProfile"

function syncAuthUser(
  queryClient: QueryClient,
  update: (user: UserDto) => UserDto,
) {
  queryClient.setQueryData<UserDto | null>(authKeys.me, (previous) =>
    previous ? update(previous) : previous,
  )
}

export function updateProfileCaches(
  queryClient: QueryClient,
  viewerId: ViewerId,
  profile: ProfileDto,
) {
  queryClient.setQueryData<ProfileDto>(profileKeys.me(viewerId), profile)
  syncAuthUser(queryClient, (previous) => ({
    ...previous,
    username: profile.username,
    fullName: profile.fullName,
    avatarUrl: profile.avatarUrl,
  }))
}

export function removeAvatarFromCaches(
  queryClient: QueryClient,
  viewerId: ViewerId,
) {
  queryClient.setQueryData<ProfileDto | undefined>(
    profileKeys.me(viewerId),
    (previous) => (previous ? { ...previous, avatarUrl: undefined } : previous),
  )
  syncAuthUser(queryClient, (previous) => ({
    ...previous,
    avatarUrl: undefined,
  }))
}

export function invalidateProfileDependentQueries(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ideaKeys.root })
  void queryClient.invalidateQueries({ queryKey: commentKeys.root })
  void queryClient.invalidateQueries({ queryKey: memberKeys.root })
}
