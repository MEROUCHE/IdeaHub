import { STATUSES, STATUS_ORDER, type IdeaStatus } from "@/lib/status"
import { cn } from "@/lib/utils"

interface StatusFilterProps {
  value: IdeaStatus | null
  onChange: (status: IdeaStatus | null) => void
}

const CHIP_BASE =
  "inline-flex min-h-[40px] items-center justify-center rounded-full border border-ink px-3.5 py-1.5 text-sm font-medium transition-colors"

function chipClassName(active: boolean) {
  return cn(
    CHIP_BASE,
    active ? "bg-ink text-cream" : "bg-white text-ink hover:bg-lavender",
  )
}

function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        aria-pressed={value === null}
        onClick={() => onChange(null)}
        className={chipClassName(value === null)}
      >
        All
      </button>
      {STATUS_ORDER.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={value === status}
          onClick={() => onChange(status)}
          className={chipClassName(value === status)}
        >
          {STATUSES[status].label}
        </button>
      ))}
    </div>
  )
}

export default StatusFilter
