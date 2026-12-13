import type { ReactNode } from "react"

interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
  illustration?: ReactNode
}

function EmptyState({ title, description, action, illustration }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-ink bg-card px-6 py-12 text-center">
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
