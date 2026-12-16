import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router"
import EmptyState from "@/components/EmptyState"
import ErrorState from "@/components/ErrorState"
import IdeaCard from "@/components/IdeaCard"
import Pagination from "@/components/Pagination"
import { ListSkeleton } from "@/components/skeletons"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { FEED_PAGE_SIZE } from "@/features/ideas/feedParams"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useIdeasFeed } from "@/features/ideas/useIdeasFeed"
import { useVoteAction } from "@/features/ideas/useVoteAction"
import MemberProfileHeader from "@/features/members/MemberProfileHeader"
import { isMemberNotFound, useMember } from "@/features/members/useMember"
import { displayName } from "@/lib/format"
import { useDocumentTitle } from "@/lib/useDocumentTitle"
import NotFoundPage from "@/routes/NotFoundPage"

function MemberProfilePage() {
  const { id } = useParams()
  const memberId = Number(id)
  const { user, isLoading: authLoading } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const memberQuery = useMember(viewerId, memberId)
  const [page, setPage] = useState(1)
  const feed = useIdeasFeed(
    viewerId,
    {
      sort: "recent",
      page: page - 1,
      size: FEED_PAGE_SIZE,
      authorId: memberId,
    },
    { enabled: !authLoading },
  )
  const { handleToggleVote, isVotePending } = useVoteAction()

  const member = memberQuery.data
  const name = member ? displayName(member) : ""
  useDocumentTitle(name ? `${name} - IdeaHub` : "IdeaHub")

  if (!Number.isFinite(memberId) || memberId <= 0) {
    return <NotFoundPage />
  }

  if (memberQuery.isError && isMemberNotFound(memberQuery.error)) {
    return <NotFoundPage />
  }

  if (memberQuery.isPending) {
    return <ListSkeleton count={3} />
  }

  if (memberQuery.isError || !member) {
    return (
      <ErrorState
        onRetry={() => {
          void memberQuery.refetch()
          void feed.refetch()
        }}
      />
    )
  }

  const isOwner = user != null && member.id != null && user.id === member.id
  const ideas = feed.data?.content ?? []
  const totalPages = feed.data?.totalPages ?? 0

  return (
    <div>
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to feed
      </Link>

      <MemberProfileHeader member={member} name={name} isOwner={isOwner} />

      <h2 className="mt-10 font-serif text-2xl font-bold text-ink">
        Published ideas
      </h2>
      <div className="mt-4">
        {feed.isPending ? (
          <ListSkeleton count={3} />
        ) : feed.isError ? (
          <ErrorState onRetry={() => void feed.refetch()} />
        ) : ideas.length === 0 ? (
          <EmptyState
            title="No published ideas yet"
            description="This member has not published any ideas yet."
          />
        ) : (
          <>
            <div className="space-y-4">
              {ideas.map((idea, index) => (
                <IdeaCard
                  key={idea.id ?? index}
                  idea={idea}
                  votePending={isVotePending(idea.id ?? -1)}
                  onToggleVote={handleToggleVote}
                />
              ))}
            </div>
            <div className="mt-8">
              <Pagination
                page={page - 1}
                totalPages={totalPages}
                onPageChange={(next) => setPage(next + 1)}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default MemberProfilePage
