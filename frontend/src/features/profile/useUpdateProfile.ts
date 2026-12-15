import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ApiError, put } from "@/api/client"
import { commentKeys } from "@/features/comments/keys"
import { authKeys } from "@/features/auth/keys"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { ideaKeys, type ViewerId } from "@/features/ideas/keys"
import { memberKeys } from "@/features/members/keys"
import { profileKeys } from "@/features/profile/keys"
import {
  toProfileRequestBody,
  type ProfileFormValues,
} from "@/features/profile/profileSchema"
import type { ProfileDto } from "@/features/profile/useProfile"

export function useUpdateProfile(viewerId: ViewerId) {
  const queryClient = useQueryClient()

  return useMutation<ProfileDto, ApiError, ProfileFormValues>({
    mutationFn: (values) =>
      put<ProfileDto>("/profile", toProfileRequestBody(values)),
    onSuccess: (profile) => {
      queryClient.setQueryData<ProfileDto>(
        profileKeys.me(viewerId),
        profile,
      )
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
      void queryClient.invalidateQueries({ queryKey: ideaKeys.root })
      void queryClient.invalidateQueries({ queryKey: commentKeys.root })
      void queryClient.invalidateQueries({ queryKey: memberKeys.root })
      toast.success("Profile saved.")
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        (error.status === 400 ||
          error.status === 401 ||
          error.status === 403 ||
          error.status === 409)
      ) {
        return
      }
      toast.error("Could not save your profile. Please try again.")
    },
  })
}
