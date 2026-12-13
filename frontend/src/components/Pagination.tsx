import { ArrowLeft, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-4"
    >
      <Button
        type="button"
        variant="secondary"
        className="h-10 min-h-[40px]"
        disabled={page <= 0}
        onClick={() => onPageChange(page - 1)}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Previous
      </Button>
      <span className="font-mono text-sm text-ink">
        Page {page + 1} of {totalPages}
      </span>
      <Button
        type="button"
        variant="secondary"
        className="h-10 min-h-[40px]"
        disabled={page >= totalPages - 1}
        onClick={() => onPageChange(page + 1)}
      >
        Next
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </nav>
  )
}

export default Pagination
