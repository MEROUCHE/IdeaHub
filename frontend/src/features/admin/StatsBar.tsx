import { ArrowUp, Check, Clock, Users, type LucideIcon } from "lucide-react"
import ErrorState from "@/components/ErrorState"
import type { ViewerId } from "@/features/ideas/keys"
import { useAdminStats } from "@/features/admin/useAdminStats"

const NUMBER_FORMATTER = new Intl.NumberFormat("en-US")

interface StatCell {
  label: string
  value: number | undefined
  Icon: LucideIcon
}

function StatsBar({ viewerId }: { viewerId: ViewerId }) {
  const statsQuery = useAdminStats(viewerId)

  if (statsQuery.isError) {
    return (
      <ErrorState
        className="mt-6 py-6"
        onRetry={() => void statsQuery.refetch()}
      />
    )
  }

  const stats = statsQuery.data
  const cells: StatCell[] = [
    { label: "Pending review", value: stats?.pendingIdeas, Icon: Clock },
    { label: "Published", value: stats?.publishedIdeas, Icon: Check },
    { label: "Members", value: stats?.members, Icon: Users },
    { label: "Total votes", value: stats?.totalVotes, Icon: ArrowUp },
  ]

  return (
    <div className="mt-6 overflow-hidden rounded-[14px] border border-ink bg-ink/10 shadow-hard">
      <div className="grid grid-cols-2 gap-px min-[640px]:grid-cols-4">
        {cells.map(({ label, value, Icon }) => {
          const formatted = NUMBER_FORMATTER.format(value ?? 0)
          return (
            <div
              key={label}
              {...(statsQuery.isPending
                ? {}
                : { role: "group", "aria-label": `${label}: ${formatted}` })}
              className="relative bg-card p-5"
            >
              {statsQuery.isPending ? (
                <div aria-hidden="true" className="motion-safe:animate-pulse">
                  <div className="h-9 w-16 rounded bg-ink/10" />
                  <div className="mt-2 h-4 w-24 rounded bg-ink/10" />
                </div>
              ) : (
                <>
                  <p className="font-serif text-3xl font-bold text-ink">
                    {formatted}
                  </p>
                  <p className="mt-1 text-sm text-ink/70">{label}</p>
                </>
              )}
              <Icon
                className="absolute top-4 right-4 size-5 text-ink/50"
                aria-hidden="true"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default StatsBar
