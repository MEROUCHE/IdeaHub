import { CircleAlert } from "lucide-react"
import EmptyState from "@/components/EmptyState"
import { Button } from "@/components/ui/button"

interface ErrorStateProps {
  message?: string
  onRetry?: () => void
  className?: string
}

function ErrorState({ message, onRetry, className }: ErrorStateProps) {
  return (
    <EmptyState
      className={className}
      title={message ?? "Something went wrong. Please try again."}
      illustration={
        <span className="flex size-12 items-center justify-center rounded-full border border-ink bg-peach text-ink">
          <CircleAlert className="size-6" aria-hidden="true" />
        </span>
      }
      action={
        onRetry ? (
          <Button type="button" onClick={onRetry}>
            Try again
          </Button>
        ) : undefined
      }
    />
  )
}

export default ErrorState
