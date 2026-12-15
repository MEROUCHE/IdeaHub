import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRight, Loader2 } from "lucide-react"
import { useEffect } from "react"
import { useForm, type Path } from "react-hook-form"
import { Link } from "react-router"
import { toast } from "sonner"
import { ApiError } from "@/api/client"
import ErrorState from "@/components/ErrorState"
import FormField from "@/components/FormField"
import PageHero from "@/components/PageHero"
import { IdCardIllustration } from "@/components/illustrations"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { getProblemFieldErrors } from "@/lib/formErrors"
import { useDocumentTitle } from "@/lib/useDocumentTitle"
import ProfilePhotoSection from "@/features/profile/ProfilePhotoSection"
import ProfileSkeleton from "@/features/profile/ProfileSkeleton"
import {
  profileSchema,
  type ProfileFormValues,
} from "@/features/profile/profileSchema"
import { useProfile } from "@/features/profile/useProfile"
import { useUpdateProfile } from "@/features/profile/useUpdateProfile"

const FIELD_ORDER: readonly Path<ProfileFormValues>[] = [
  "username",
  "fullName",
  "bio",
]

function ProfilePage() {
  useDocumentTitle("My profile - IdeaHub")

  const { user } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const profileQuery = useProfile(viewerId)
  const updateProfile = useUpdateProfile(viewerId)
  const profile = profileQuery.data

  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { username: "", fullName: "", bio: "" },
  })

  useEffect(() => {
    if (profile) {
      reset({
        username: profile.username ?? "",
        fullName: profile.fullName ?? "",
        bio: profile.bio ?? "",
      })
    }
  }, [profile, reset])

  const bio = watch("bio") ?? ""
  const pending = updateProfile.isPending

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
          "Could not save your profile. Please try again.",
        )
        let focused = false
        for (const field of FIELD_ORDER) {
          const fieldMessage = fieldErrors[field]
          if (fieldMessage) {
            setError(field, { type: "server", message: fieldMessage }, {
              shouldFocus: !focused,
            })
            focused = true
          }
        }
        if (!focused) {
          toast.error(message)
        }
        return
      }
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        return
      }
      if (!(error instanceof ApiError)) {
        toast.error("Could not save your profile. Please try again.")
      }
    }
  }

  return (
    <div>
      <PageHero
        title="My profile"
        subtitle="Tell the community a little about yourself."
        tone="lavender"
        illustration={<IdCardIllustration className="w-32" />}
      />

      {profileQuery.isPending ? (
        <ProfileSkeleton />
      ) : profileQuery.isError || !profile ? (
        <div className="mt-6">
          <ErrorState onRetry={() => void profileQuery.refetch()} />
        </div>
      ) : (
        <div className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <ProfilePhotoSection profile={profile} viewerId={viewerId} />
            {profile.id != null ? (
              <Link
                to={`/members/${profile.id}`}
                className="inline-flex min-h-[40px] items-center rounded-full border border-ink bg-lavender px-4 text-sm font-medium text-ink hover:bg-lavender/70 focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none"
              >
                View public profile
              </Link>
            ) : null}
          </div>

          <div className="my-6 border-t border-ink/15" />

          <form
            className="space-y-5"
            onSubmit={(event) => {
              void handleSubmit(onSubmit)(event)
            }}
            noValidate
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                label="Full name"
                htmlFor="fullName"
                error={errors.fullName?.message}
              >
                <Input
                  {...register("fullName")}
                  className="h-11 rounded-[10px]"
                  autoComplete="name"
                  disabled={pending}
                />
              </FormField>

              <FormField
                label="Username"
                htmlFor="username"
                error={errors.username?.message}
              >
                <Input
                  {...register("username")}
                  className="h-11 rounded-[10px]"
                  autoComplete="username"
                  disabled={pending}
                />
              </FormField>
            </div>

            <FormField
              label="Email address"
              htmlFor="email"
              hint="Email cannot be changed in this version."
            >
              <Input
                id="email"
                type="email"
                value={profile.email ?? ""}
                readOnly
                aria-readonly="true"
                className="h-11 rounded-[10px] border-ink bg-cream text-ink/70"
              />
            </FormField>

            <FormField
              label="Biography"
              htmlFor="bio"
              error={errors.bio?.message}
              counter={{ current: bio.length, max: 500 }}
            >
              <Textarea
                {...register("bio")}
                id="bio"
                rows={4}
                className="rounded-[10px]"
                disabled={pending}
              />
            </FormField>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                disabled={pending || !isDirty}
                className="h-11 rounded-[10px] border border-ink bg-ink px-5 text-cream hover:bg-ink/85"
              >
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : null}
                Save changes
                {pending ? null : (
                  <ArrowRight className="size-4" aria-hidden="true" />
                )}
              </Button>
              {isDirty ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => reset()}
                  className="h-11 rounded-[10px] border-ink bg-white px-5 text-ink hover:bg-lavender"
                >
                  Reset
                </Button>
              ) : null}
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default ProfilePage
