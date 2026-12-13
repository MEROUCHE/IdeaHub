import { Search } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import ErrorState from "@/components/ErrorState"
import Pagination from "@/components/Pagination"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TableRowsSkeleton } from "@/components/skeletons"
import AdminIdeasTable from "@/features/admin/AdminIdeasTable"
import { useAdminParams } from "@/features/admin/adminParams"
import type { AdminStatusFilter } from "@/features/admin/keys"
import { useAdminIdeas } from "@/features/admin/useAdminIdeas"
import type { ViewerId } from "@/features/ideas/keys"
import { cn } from "@/lib/utils"
import { STATUSES, STATUS_ORDER } from "@/lib/status"

const FILTERS: readonly AdminStatusFilter[] = [...STATUS_ORDER, "ALL"]

const CHIP_BASE =
  "rounded-full border border-ink px-3.5 py-1.5 text-sm font-medium transition-colors"

function IdeaManagementCard({ viewerId }: { viewerId: ViewerId }) {
  const { params, apiParams, setParams, clearFilters } = useAdminParams()
  const ideasQuery = useAdminIdeas(viewerId, apiParams)

  const [localSearch, setLocalSearch] = useState(params.q)
  const [previousQ, setPreviousQ] = useState(params.q)
  if (previousQ !== params.q) {
    setPreviousQ(params.q)
    setLocalSearch(params.q)
  }

  useEffect(() => {
    if (localSearch === params.q) {
      return
    }
    const timeout = setTimeout(() => {
      setParams({ q: localSearch })
    }, 300)
    return () => {
      clearTimeout(timeout)
    }
  }, [localSearch, params.q, setParams])

  const tableRef = useRef<HTMLDivElement>(null)
  const isFirstRender = useRef(true)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const reduceMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    tableRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    })
  }, [params.page])

  const ideas = ideasQuery.data?.content ?? []
  const totalPages = ideasQuery.data?.totalPages ?? 0
  const isBarePendingEmpty =
    params.status === "PENDING" && params.q === ""

  return (
    <section className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-3xl font-bold text-ink">
          Idea management
        </h2>
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink/50"
            aria-hidden="true"
          />
          <Input
            value={localSearch}
            onChange={(event) => setLocalSearch(event.target.value)}
            placeholder="Search title or author"
            aria-label="Search title or author"
            className="h-11 rounded-[10px] border-ink bg-white pl-9"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {FILTERS.map((status) => {
          const active = params.status === status
          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => setParams({ status })}
              className={cn(
                CHIP_BASE,
                active
                  ? "bg-ink text-cream"
                  : "bg-white text-ink hover:bg-lavender",
              )}
            >
              {status === "ALL" ? "All" : STATUSES[status].label}
            </button>
          )
        })}
      </div>

      <div ref={tableRef} className="mt-4 scroll-mt-4">
        {ideasQuery.isPending ? (
          <TableRowsSkeleton rows={5} columns={4} />
        ) : ideasQuery.isError ? (
          <ErrorState onRetry={() => void ideasQuery.refetch()} />
        ) : ideas.length === 0 ? (
          isBarePendingEmpty ? (
            <p className="py-10 text-center font-medium text-ink">
              Nothing waiting for review.
            </p>
          ) : (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="font-medium text-ink">
                No ideas match your filters.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="border-ink bg-white text-ink hover:bg-lavender"
              >
                Clear filters
              </Button>
            </div>
          )
        ) : (
          <>
            <AdminIdeasTable ideas={ideas} />
            <div className="mt-6">
              <Pagination
                page={params.page - 1}
                totalPages={totalPages}
                onPageChange={(page) => setParams({ page: page + 1 })}
              />
            </div>
          </>
        )}
      </div>
    </section>
  )
}

export default IdeaManagementCard
