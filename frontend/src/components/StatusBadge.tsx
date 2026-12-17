import { STATUSES, type IdeaStatus, type StatusTone } from "@/lib/status"
import { cn } from "@/lib/utils"

interface StatusBadgeProps {
  status: IdeaStatus
  className?: string
}

const TONE_CLASSES: Record<StatusTone, string> = {
  amber: "bg-amber-100 text-amber-900",
  green: "bg-green-100 text-green-900",
  red: "bg-red-100 text-red-900",
  gray: "bg-gray-200 text-gray-700",
}

const DOT_CLASSES: Record<StatusTone, string> = {
  amber: "bg-amber-500",
  green: "bg-green-600",
  red: "bg-red-500",
  gray: "bg-gray-500",
}

function StatusBadge({ status, className }: StatusBadgeProps) {
  const info = STATUSES[status]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-xs transition-colors",
        TONE_CLASSES[info.tone],
        className,
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", DOT_CLASSES[info.tone])}
        aria-hidden="true"
      />
      {info.label}
    </span>
  )
}

export default StatusBadge
