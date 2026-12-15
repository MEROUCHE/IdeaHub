import { Loader2 } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"
import Avatar from "@/components/Avatar"
import ConfirmDialog from "@/components/ConfirmDialog"
import { Button } from "@/components/ui/button"
import type { ViewerId } from "@/features/ideas/keys"
import { displayName } from "@/lib/format"
import { roleLabel } from "@/lib/roles"
import type { ProfileDto } from "@/features/profile/useProfile"
import {
  MAX_AVATAR_BYTES,
  useRemoveAvatar,
  useUploadAvatar,
} from "@/features/profile/useAvatar"

interface ProfilePhotoSectionProps {
  profile: ProfileDto
  viewerId: ViewerId
}

const ACCEPTED_TYPES = ["image/jpeg", "image/png"] as const

function ProfilePhotoSection({ profile, viewerId }: ProfilePhotoSectionProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const uploadAvatar = useUploadAvatar(viewerId)
  const removeAvatar = useRemoveAvatar(viewerId)
  const pending = uploadAvatar.isPending || removeAvatar.isPending
  const name = displayName(profile)

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) {
      return
    }
    if (!ACCEPTED_TYPES.includes(file.type as (typeof ACCEPTED_TYPES)[number])) {
      toast.error("Please choose a JPEG or PNG image.")
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("The image is too large. The maximum size is 2 MB.")
      return
    }
    const formData = new FormData()
    formData.append("file", file)
    void uploadAvatar.mutateAsync(formData).catch(() => undefined)
  }

  const onRemove = async () => {
    try {
      await removeAvatar.mutateAsync()
      setConfirmOpen(false)
    } catch {
      setConfirmOpen(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative w-fit shrink-0">
        <Avatar name={name} avatarUrl={profile.avatarUrl} size="xl" eager />
        {pending ? (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/50">
            <Loader2
              className="size-6 animate-spin text-cream"
              aria-hidden="true"
            />
            <span className="sr-only">Updating photo</span>
          </span>
        ) : null}
      </div>
      <div>
        <h2 className="font-serif text-2xl font-bold text-ink">{name}</h2>
        <p className="mt-1 font-mono text-sm text-ink/70">
          @{profile.username ?? ""} · {roleLabel(profile.role)}
        </p>
        <h3 className="mt-4 font-serif text-lg font-bold text-ink">
          Profile photo
        </h3>
        <p className="mt-1 text-sm text-ink/70">
          JPEG or PNG, at most 2 MB. Your photo appears next to your ideas and
          comments.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg"
            className="sr-only"
            aria-label="Profile photo file"
            onChange={onFileChange}
            disabled={pending}
          />
          <Button
            type="button"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
            className="h-10 rounded-[10px] border border-ink bg-ink px-4 text-cream hover:bg-ink/85"
          >
            Upload photo
          </Button>
          {profile.avatarUrl ? (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setConfirmOpen(true)}
              className="h-10 rounded-[10px] border-ink bg-white px-4 text-ink hover:bg-lavender"
            >
              Remove photo
            </Button>
          ) : null}
        </div>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Remove your photo?"
        description="Your photo will be removed from your profile, ideas and comments."
        confirmLabel="Remove photo"
        tone="danger"
        pending={removeAvatar.isPending}
        onConfirm={() => {
          void onRemove()
        }}
      />
    </div>
  )
}

export default ProfilePhotoSection
