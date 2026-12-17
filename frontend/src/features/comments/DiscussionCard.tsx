import { Loader2 } from "lucide-react"
import { useRef } from "react"
import { Link, useLocation } from "react-router"
import ErrorState from "@/components/ErrorState"
import { Button } from "@/components/ui/button"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import AddCommentForm from "@/features/comments/AddCommentForm"
import CommentItem from "@/features/comments/CommentItem"
import { useComments } from "@/features/comments/useComments"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useFlipList } from "@/lib/useFlip"
import type { IdeaStatus } from "@/lib/status"

interface DiscussionCardProps {
  ideaId: number
  status: IdeaStatus | undefined
  commentCount: number
}

function DiscussionSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="motion-fade-in space-y-4 motion-safe:animate-pulse"
    >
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
  )
}

function DiscussionCard({ ideaId, status, commentCount }: DiscussionCardProps) {
  const { user } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const commentsQuery = useComments(viewerId, ideaId)
  const location = useLocation()

  const comments =
    commentsQuery.data?.pages.flatMap((page) => page.content ?? []) ?? []
  const listRef = useRef<HTMLUListElement>(null)
  useFlipList(
    listRef,
    comments.map((comment) => comment.id ?? "").join(","),
  )
  const countLabel =
    commentCount === 1 ? "1 comment" : `${commentCount} comments`

  const loginPath = `/login?next=${encodeURIComponent(
    `${location.pathname}${location.search}`,
  )}`

  return (
    <section className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
      <h2 className="font-serif text-2xl font-bold text-ink">Discussion</h2>
      <p className="mt-1 font-mono text-sm text-ink/70">{countLabel}</p>

      <div className="mt-4">
        {commentsQuery.isPending ? (
          <DiscussionSkeleton />
        ) : commentsQuery.isError ? (
          <ErrorState onRetry={() => void commentsQuery.refetch()} />
        ) : (
          <>
            {comments.length === 0 ? (
              <p className="rounded-[10px] border border-dashed border-ink/40 bg-cream px-4 py-6 text-center text-sm text-ink/70">
                No comments yet. Start the discussion.
              </p>
            ) : (
              <ul ref={listRef} className="divide-y divide-ink/10">
                {comments.map((comment, index) => (
                  <CommentItem
                    key={comment.id ?? index}
                    comment={comment}
                    ideaId={ideaId}
                    viewerId={viewerId}
                    currentUserId={user?.id ?? null}
                    isAdmin={user?.role === "ADMIN"}
                    riseIndex={index}
                  />
                ))}
              </ul>
            )}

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
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Loading…
                  </>
                ) : (
                  "Load more comments"
                )}
              </Button>
            ) : null}
          </>
        )}
      </div>

      <div className="mt-6 border-t border-ink/10 pt-6">
        {!user ? (
          <div className="rounded-[10px] border border-ink bg-cream px-4 py-4 text-center text-sm text-ink">
            Log in to join the discussion.{" "}
            <Link
              to={loginPath}
              className="font-medium text-brand underline underline-offset-2"
            >
              Log in
            </Link>
          </div>
        ) : status === "ARCHIVED" ? (
          <p className="text-sm text-ink/70">
            This idea is archived. New comments are closed.
          </p>
        ) : status !== "APPROVED" ? (
          <p className="text-sm text-ink/70">
            Comments open once the idea is published.
          </p>
        ) : (
          <AddCommentForm ideaId={ideaId} viewerId={viewerId} />
        )}
      </div>
    </section>
  )
}

export default DiscussionCard
