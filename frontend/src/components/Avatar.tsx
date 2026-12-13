import { initials } from "@/lib/format"
import { cn } from "@/lib/utils"

export type AvatarSize = "sm" | "md" | "lg"

interface AvatarProps {
  name: string
  avatarUrl?: string | null
  size?: AvatarSize
  className?: string
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "size-7 text-[10px]",
  md: "size-10 text-xs",
  lg: "size-14 text-base",
}

function Avatar({ name, avatarUrl, size = "md", className }: AvatarProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-ink bg-lavender font-sans font-bold text-ink",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  )
}

export default Avatar
