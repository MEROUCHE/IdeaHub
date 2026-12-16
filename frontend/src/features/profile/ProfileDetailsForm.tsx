import { ArrowRight, Loader2 } from "lucide-react"
import FormField from "@/components/FormField"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { ViewerId } from "@/features/ideas/keys"
import type { ProfileDto } from "@/features/profile/useProfile"
import { useProfileDetailsForm } from "@/features/profile/useProfileDetailsForm"
import { PROFILE_BIO_MAX_LENGTH } from "@/lib/fieldLimits"

interface ProfileDetailsFormProps {
  profile: ProfileDto
  viewerId: ViewerId
}

function ProfileDetailsForm({ profile, viewerId }: ProfileDetailsFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    errors,
    isDirty,
    bio,
    pending,
    onSubmit,
  } = useProfileDetailsForm(profile, viewerId)

  return (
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
        counter={{ current: bio.length, max: PROFILE_BIO_MAX_LENGTH }}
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
  )
}

export default ProfileDetailsForm
