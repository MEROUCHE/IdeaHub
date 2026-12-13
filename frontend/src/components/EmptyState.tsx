import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
  illustration?: ReactNode
  className?: string
}

function EmptyState({ title, description, action, illustration, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-ink bg-card px-6 py-12 text-center", className)}>
      {illustration}
      <h2 className="font-serif text-2xl font-bold text-ink">{title}</h2>
      {description ? (
        <p className="max-w-md text-sm text-ink/70">{description}</p>
      ) : null}
      {action}
    </div>
  )
}

export default EmptyState
