import { Loader2 } from "lucide-react"
import ErrorState from "@/components/ErrorState"
import { Button } from "@/components/ui/button"
import AdminCommentRow from "@/features/admin/AdminCommentRow"
import { useComments } from "@/features/comments/useComments"
import type { ViewerId } from "@/features/ideas/keys"

interface AdminReviewCommentsProps {
  ideaId: number
  viewerId: ViewerId
}

function AdminReviewComments({ ideaId, viewerId }: AdminReviewCommentsProps) {
  const commentsQuery = useComments(viewerId, ideaId)
  const comments =
    commentsQuery.data?.pages.flatMap((page) => page.content ?? []) ?? []

  return (
    <section className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
      <h2 className="font-serif text-2xl font-bold text-ink">Comments</h2>

      {commentsQuery.isPending ? (
        <div aria-hidden="true" className="mt-4 space-y-4 motion-safe:animate-pulse">
          {[0, 1].map((row) => (
            <div key={row} className="flex gap-3">
              <div className="size-7 shrink-0 rounded-full bg-ink/10" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 rounded bg-ink/10" />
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
        <p className="mt-4 text-ink/70">No comments on this idea.</p>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-ink/10">
            {comments.map((comment, index) => (
              <AdminCommentRow
                key={comment.id ?? index}
                comment={comment}
                ideaId={ideaId}
                viewerId={viewerId}
              />
            ))}
          </ul>
          {commentsQuery.hasNextPage ? (
            <Button
              type="button"
              variant="outline"
              disabled={commentsQuery.isFetchingNextPage}
              onClick={() => void commentsQuery.fetchNextPage()}
              className="mt-4 h-11 w-full border-ink bg-white text-ink hover:bg-lavender"
            >
              {commentsQuery.isFetchingNextPage ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Loading…
                </>
              ) : (
                "Load more comments"
              )}
            </Button>
          ) : null}
        </>
      )}
    </section>
  )
}

export default AdminReviewComments
