import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ApiError, del, postForm } from "@/api/client"
import { authKeys } from "@/features/auth/keys"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { commentKeys } from "@/features/comments/keys"
import { ideaKeys, type ViewerId } from "@/features/ideas/keys"
import { memberKeys } from "@/features/members/keys"
import { profileKeys } from "@/features/profile/keys"
import type { ProfileDto } from "@/features/profile/useProfile"

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024

export function avatarErrorMessage(error: unknown): string | null {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      return null
    }
    if (error.status === 413) {
      return "The image is too large. The maximum size is 2 MB."
    }
    if (error.status === 400 && error.detail) {
      return error.detail
    }
  }
  return "Could not update your photo. Please try again."
}

function invalidateAvatarQueries(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  void queryClient.invalidateQueries({ queryKey: ideaKeys.root })
  void queryClient.invalidateQueries({ queryKey: commentKeys.root })
  void queryClient.invalidateQueries({ queryKey: memberKeys.root })
}

export function useUploadAvatar(viewerId: ViewerId) {
  const queryClient = useQueryClient()

  return useMutation<ProfileDto, ApiError, FormData>({
    mutationFn: (formData) => postForm<ProfileDto>("/profile/avatar", formData),
    onSuccess: (profile) => {
      queryClient.setQueryData<ProfileDto>(profileKeys.me(viewerId), profile)
      queryClient.setQueryData<UserDto | null>(authKeys.me, (previous) =>
        previous
          ? {
              ...previous,
              username: profile.username,
              fullName: profile.fullName,
              avatarUrl: profile.avatarUrl,
            }
          : previous,
      )
      invalidateAvatarQueries(queryClient)
      toast.success("Photo updated.")
    },
    onError: (error) => {
      const message = avatarErrorMessage(error)
      if (message) {
        toast.error(message)
      }
    },
  })
}

export function useRemoveAvatar(viewerId: ViewerId) {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, void>({
    mutationFn: () => del<void>("/profile/avatar"),
    onSuccess: () => {
      queryClient.setQueryData<ProfileDto | undefined>(
        profileKeys.me(viewerId),
        (previous) =>
          previous ? { ...previous, avatarUrl: undefined } : previous,
      )
      queryClient.setQueryData<UserDto | null>(authKeys.me, (previous) =>
        previous ? { ...previous, avatarUrl: undefined } : previous,
      )
      invalidateAvatarQueries(queryClient)
      toast.success("Photo removed.")
    },
    onError: (error) => {
      const message = avatarErrorMessage(error)
      if (message) {
        toast.error(message)
      }
    },
  })
}
