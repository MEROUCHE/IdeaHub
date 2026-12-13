function PageSkeleton() {
  return (
    <div aria-hidden="true" className="motion-safe:animate-pulse">
      <div className="h-28 rounded-[14px] border border-ink bg-lavender px-6 py-10 shadow-hard sm:px-10">
        <div className="h-10 w-64 rounded bg-ink/10" />
        <div className="mt-3 h-4 w-80 rounded bg-ink/10" />
      </div>
      <div className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
        <div className="space-y-2">
          <div className="h-4 w-28 rounded bg-ink/10" />
          <div className="h-11 rounded-[10px] bg-ink/10" />
        </div>
        <div className="mt-5 space-y-2">
          <div className="h-4 w-24 rounded bg-ink/10" />
          <div className="h-11 rounded-[10px] bg-ink/10" />
        </div>
        <div className="mt-5 space-y-2">
          <div className="h-4 w-28 rounded bg-ink/10" />
          <div className="h-32 rounded-[10px] bg-ink/10" />
        </div>
      </div>
    </div>
  )
}

export default PageSkeleton
