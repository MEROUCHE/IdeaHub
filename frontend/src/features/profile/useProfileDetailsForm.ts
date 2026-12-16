import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { useForm, useWatch, type Path } from "react-hook-form"
import { toast } from "sonner"
import { ApiError } from "@/api/client"
import type { ViewerId } from "@/features/ideas/keys"
import {
  profileSchema,
  type ProfileFormValues,
} from "@/features/profile/profileSchema"
import type { ProfileDto } from "@/features/profile/useProfile"
import { useUpdateProfile } from "@/features/profile/useUpdateProfile"
import {
  applyOrderedFieldErrors,
  getProblemFieldErrors,
} from "@/lib/formErrors"

const FIELD_ORDER: readonly Path<ProfileFormValues>[] = [
  "username",
  "fullName",
  "bio",
]

const SAVE_ERROR_MESSAGE = "Could not save your profile. Please try again."

export function useProfileDetailsForm(
  profile: ProfileDto,
  viewerId: ViewerId,
) {
  const updateProfile = useUpdateProfile(viewerId)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { username: "", fullName: "", bio: "" },
  })

  useEffect(() => {
    reset({
      username: profile.username ?? "",
      fullName: profile.fullName ?? "",
      bio: profile.bio ?? "",
    })
  }, [profile, reset])

  const onSubmit = async (values: ProfileFormValues) => {
    try {
      await updateProfile.mutateAsync(values)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError(
          "username",
          { type: "server", message: "That username is already taken." },
          { shouldFocus: true },
        )
        return
      }
      if (error instanceof ApiError && error.status === 400) {
        const { fieldErrors, message } = getProblemFieldErrors(
          error,
          SAVE_ERROR_MESSAGE,
        )
        const ordered = applyOrderedFieldErrors(
          fieldErrors,
          FIELD_ORDER,
          setError,
          { focusFirst: true },
        )
        if (ordered.length === 0) {
          toast.error(message)
        }
        return
      }
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 403)
      ) {
        return
      }
      if (!(error instanceof ApiError)) {
        toast.error(SAVE_ERROR_MESSAGE)
      }
    }
  }

  return {
    register,
    handleSubmit,
    reset,
    errors,
    isDirty,
    bio: useWatch({ control, name: "bio" }) ?? "",
    pending: updateProfile.isPending,
    onSubmit,
  }
}
