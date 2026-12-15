import { useState } from "react"
import { initials } from "@/lib/format"
import { cn } from "@/lib/utils"

export type AvatarSize = "sm" | "md" | "lg" | "xl"

interface AvatarProps {
  name: string
  avatarUrl?: string | null
  size?: AvatarSize
  className?: string
  eager?: boolean
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "size-7 text-[10px]",
  md: "size-10 text-xs",
  lg: "size-14 text-base",
  xl: "size-24 text-2xl",
}

function Avatar({
  name,
  avatarUrl,
  size = "md",
  className,
  eager = false,
}: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-ink bg-lavender font-sans font-bold text-ink",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {showImage ? (
        <img
          src={avatarUrl ?? undefined}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="size-full object-cover"
          onError={() => setFailedUrl(avatarUrl ?? null)}
        />
      ) : (
        initials(name)
      )}
    </span>
  )
}

export default Avatar
