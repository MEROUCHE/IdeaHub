import { ShieldAlert } from "lucide-react"
import { cn } from "@/lib/utils"

interface RejectionReasonNoticeProps {
  reason: string
  titleAs?: "h2" | "h3"
  className?: string
}

function RejectionReasonNotice({
  reason,
  titleAs: Title = "h2",
  className,
}: RejectionReasonNoticeProps) {
  return (
    <div
      className={cn(
        "flex gap-3 rounded-[10px] border border-ink bg-cream p-4",
        className,
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ink bg-peach text-ink">
        <ShieldAlert className="size-5" aria-hidden="true" />
      </span>
      <div>
        <Title className="font-serif text-lg font-bold text-ink">
          Reason from the owner
        </Title>
        <p className="mt-1 text-sm whitespace-pre-wrap text-ink/80">{reason}</p>
      </div>
    </div>
  )
}

export default RejectionReasonNotice
