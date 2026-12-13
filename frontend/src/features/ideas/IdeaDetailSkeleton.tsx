function IdeaDetailSkeleton() {
  return (
    <div aria-hidden="true" className="motion-safe:animate-pulse">
      <div className="h-5 w-32 rounded bg-ink/10" />
      <article className="mt-4 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
        <div className="flex gap-2">
          <div className="h-6 w-24 rounded-full bg-ink/10" />
          <div className="h-6 w-28 rounded-full bg-ink/10" />
        </div>
        <div className="mt-5 space-y-2">
          <div className="h-10 w-3/4 rounded bg-ink/10" />
          <div className="h-10 w-1/2 rounded bg-ink/10" />
        </div>
        <div className="mt-5 flex items-center gap-2">
          <div className="size-7 rounded-full bg-ink/10" />
          <div className="h-4 w-32 rounded bg-ink/10" />
          <div className="h-4 w-24 rounded bg-ink/10" />
        </div>
        <div className="mt-6 space-y-2">
          <div className="h-4 w-full rounded bg-ink/10" />
          <div className="h-4 w-full rounded bg-ink/10" />
          <div className="h-4 w-2/3 rounded bg-ink/10" />
        </div>
        <div className="mt-6 h-9 w-20 rounded-lg bg-ink/10" />
      </article>
      <section className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
        <div className="h-7 w-40 rounded bg-ink/10" />
        <div className="mt-4 h-4 w-56 rounded bg-ink/10" />
      </section>
    </div>
  )
}

export default IdeaDetailSkeleton
