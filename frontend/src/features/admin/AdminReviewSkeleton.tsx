function AdminReviewSkeleton() {
  return (
    <div aria-hidden="true" className="motion-safe:animate-pulse">
      <div className="h-28 rounded-[14px] border border-ink bg-ink px-6 py-10 shadow-hard sm:px-10">
        <div className="h-10 w-64 rounded bg-cream/20" />
        <div className="mt-3 h-4 w-80 rounded bg-cream/20" />
      </div>
      <div className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
        <div className="flex gap-2">
          <div className="h-6 w-24 rounded-full bg-ink/10" />
          <div className="h-6 w-28 rounded-full bg-ink/10" />
        </div>
        <div className="mt-5 h-10 w-2/3 rounded bg-ink/10" />
        <div className="mt-5 flex items-center gap-2">
          <div className="size-7 rounded-full bg-ink/10" />
          <div className="h-4 w-40 rounded bg-ink/10" />
        </div>
        <div className="mt-6 space-y-2">
          <div className="h-4 w-full rounded bg-ink/10" />
          <div className="h-4 w-2/3 rounded bg-ink/10" />
        </div>
      </div>
      <div className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
        <div className="h-7 w-32 rounded bg-ink/10" />
        <div className="mt-4 h-11 w-48 rounded-[10px] bg-ink/10" />
      </div>
    </div>
  )
}

export default AdminReviewSkeleton
