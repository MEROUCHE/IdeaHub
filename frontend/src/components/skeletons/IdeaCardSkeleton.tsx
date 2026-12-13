function IdeaCardSkeleton() {
  return (
    <article
      aria-hidden="true"
      className="flex overflow-hidden rounded-[14px] border border-ink bg-card shadow-hard motion-safe:animate-pulse"
    >
      <div className="flex min-w-0 flex-1 flex-col p-5 min-[640px]:flex-row min-[640px]:gap-4 sm:p-6">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="h-6 w-24 rounded-full bg-ink/10" />
          <div className="space-y-2">
            <div className="h-7 w-3/4 rounded bg-ink/10" />
            <div className="h-7 w-1/2 rounded bg-ink/10" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-full rounded bg-ink/10" />
            <div className="h-4 w-2/3 rounded bg-ink/10" />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <div className="size-7 rounded-full bg-ink/10" />
            <div className="h-4 w-28 rounded bg-ink/10" />
            <div className="h-4 w-20 rounded bg-ink/10" />
          </div>
        </div>
        <div className="flex items-center gap-3 pt-3 min-[640px]:flex-col min-[640px]:items-end min-[640px]:gap-2 min-[640px]:pt-0">
          <div className="h-9 w-16 rounded-lg bg-ink/10" />
          <div className="h-4 w-20 rounded bg-ink/10" />
        </div>
      </div>
    </article>
  )
}

export default IdeaCardSkeleton
