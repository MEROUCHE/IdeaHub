function ProfileSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard motion-safe:animate-pulse sm:p-8"
    >
      <div className="flex items-center gap-4">
        <div className="size-14 shrink-0 rounded-full bg-ink/10" />
        <div className="space-y-2">
          <div className="h-7 w-44 rounded bg-ink/10" />
          <div className="h-4 w-36 rounded bg-ink/10" />
        </div>
      </div>
      <div className="my-6 border-t border-ink/15" />
      <div className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="h-11 rounded-[10px] bg-ink/10" />
          <div className="h-11 rounded-[10px] bg-ink/10" />
        </div>
        <div className="h-11 rounded-[10px] bg-ink/10" />
        <div className="h-28 rounded-[10px] bg-ink/10" />
        <div className="h-11 rounded-[10px] bg-ink/10" />
        <div className="h-11 w-36 rounded-[10px] bg-ink/10" />
      </div>
    </div>
  )
}

export default ProfileSkeleton
