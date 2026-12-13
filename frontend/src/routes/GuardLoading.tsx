import { Loader2 } from "lucide-react"

function GuardLoading() {
  return (
    <div className="flex items-center justify-center py-16">
      <span
        role="status"
        aria-label="Loading"
        className="flex items-center justify-center text-ink"
      >
        <Loader2 className="size-8 animate-spin" aria-hidden="true" />
        <span className="sr-only">Loading</span>
      </span>
    </div>
  )
}

export default GuardLoading
