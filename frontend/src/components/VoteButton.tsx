import { ArrowUp, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface VoteButtonProps {
  count: number
  hasVoted: boolean
  disabled?: boolean
  disabledReason?: string
  pending?: boolean
  onToggle: (hasVoted: boolean) => void
}

function VoteButton({
  count,
  hasVoted,
  disabled = false,
  disabledReason,
  pending = false,
  onToggle,
}: VoteButtonProps) {
  const isDisabled = disabled || pending

  return (
    <button
      type="button"
      aria-pressed={hasVoted}
      aria-label={
        hasVoted ? `Remove your vote, ${count} votes` : `Vote, ${count} votes`
      }
      disabled={isDisabled}
      title={disabled ? disabledReason : undefined}
      onClick={(event) => {
        event.stopPropagation()
        if (isDisabled) {
          return
        }
        onToggle(hasVoted)
      }}
      className={cn(
        "inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-ink px-2.5 py-1.5 font-mono text-sm font-medium transition-colors duration-[var(--motion-fast)] outline-none focus-visible:ring-2 focus-visible:ring-ink",
        hasVoted
          ? "bg-ink text-cream hover:bg-ink/85"
          : "bg-white text-ink hover:bg-lavender",
        isDisabled && "opacity-60",
      )}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <ArrowUp className="size-4" aria-hidden="true" />
      )}
      <span key={count} className="motion-pop">
        {count}
      </span>
    </button>
  )
}

export default VoteButton
