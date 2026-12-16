import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ApiError, del, postForm } from "@/api/client"
import type { ViewerId } from "@/features/ideas/keys"
import {
  invalidateProfileDependentQueries,
  removeAvatarFromCaches,
  updateProfileCaches,
} from "@/features/profile/cache"
import type { ProfileDto } from "@/features/profile/useProfile"

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024

function avatarErrorMessage(error: unknown): string | null {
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

export function useUploadAvatar(viewerId: ViewerId) {
  const queryClient = useQueryClient()

  return useMutation<ProfileDto, ApiError, FormData>({
    mutationFn: (formData) => postForm<ProfileDto>("/profile/avatar", formData),
    onSuccess: (profile) => {
      updateProfileCaches(queryClient, viewerId, profile)
      invalidateProfileDependentQueries(queryClient)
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
      removeAvatarFromCaches(queryClient, viewerId)
      invalidateProfileDependentQueries(queryClient)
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
