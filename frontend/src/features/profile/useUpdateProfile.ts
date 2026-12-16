import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ApiError, put } from "@/api/client"
import type { ViewerId } from "@/features/ideas/keys"
import {
  invalidateProfileDependentQueries,
  updateProfileCaches,
} from "@/features/profile/cache"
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
      updateProfileCaches(queryClient, viewerId, profile)
      invalidateProfileDependentQueries(queryClient)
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
