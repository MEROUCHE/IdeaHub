import { useState } from "react"
import ErrorState from "@/components/ErrorState"
import Pagination from "@/components/Pagination"
import RecentCommentRow from "@/features/admin/RecentCommentRow"
import { useAdminComments } from "@/features/admin/useAdminComments"
import type { ViewerId } from "@/features/ideas/keys"

const PAGE_SIZE = 10

function RecentCommentsCard({ viewerId }: { viewerId: ViewerId }) {
  const [page, setPage] = useState(0)
  const commentsQuery = useAdminComments(viewerId, {
    page,
    size: PAGE_SIZE,
  })

  const comments = commentsQuery.data?.content ?? []
  const totalPages = commentsQuery.data?.totalPages ?? 0

  return (
    <section className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
      <h2 className="font-serif text-2xl font-bold text-ink">
        Recent comments
      </h2>

      {commentsQuery.isPending ? (
        <div aria-hidden="true" className="mt-4 space-y-4 motion-safe:animate-pulse">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex gap-3">
              <div className="size-7 shrink-0 rounded-full bg-ink/10" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-44 rounded bg-ink/10" />
                <div className="h-4 w-2/3 rounded bg-ink/10" />
              </div>
            </div>
          ))}
        </div>
      ) : commentsQuery.isError ? (
        <div className="mt-4">
          <ErrorState onRetry={() => void commentsQuery.refetch()} />
        </div>
      ) : comments.length === 0 ? (
        <p className="mt-4 text-ink/70">No comments yet.</p>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-ink/10">
            {comments.map((comment, index) => (
              <RecentCommentRow
                key={comment.id ?? index}
                comment={comment}
                viewerId={viewerId}
              />
            ))}
          </ul>
          <div className="mt-6">
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        </>
      )}
    </section>
  )
}

export default RecentCommentsCard
