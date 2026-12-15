import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router"
import Avatar from "@/components/Avatar"
import EmptyState from "@/components/EmptyState"
import ErrorState from "@/components/ErrorState"
import IdeaCard from "@/components/IdeaCard"
import Pagination from "@/components/Pagination"
import { Button } from "@/components/ui/button"
import { ListSkeleton } from "@/components/skeletons"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { FEED_PAGE_SIZE } from "@/features/ideas/feedParams"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useIdeasFeed } from "@/features/ideas/useIdeasFeed"
import { useVoteAction } from "@/features/ideas/useVoteAction"
import { isMemberNotFound, useMember } from "@/features/members/useMember"
import { displayName, formatDate } from "@/lib/format"
import { roleLabel } from "@/lib/roles"
import { useDocumentTitle } from "@/lib/useDocumentTitle"
import NotFoundPage from "@/routes/NotFoundPage"

function MemberProfilePage() {
  const { id } = useParams()
  const memberId = Number(id)
  const { user } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const memberQuery = useMember(viewerId, memberId)
  const [page, setPage] = useState(1)
  const feed = useIdeasFeed(viewerId, {
    sort: "recent",
    page: page - 1,
    size: FEED_PAGE_SIZE,
    authorId: memberId,
  })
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
  const joined = formatDate(member.memberSince ?? "")

  return (
    <div>
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to feed
      </Link>

      <section className="mt-4 rounded-[14px] border border-ink bg-lavender p-6 shadow-hard sm:p-8">
        <div className="flex flex-wrap items-start gap-5">
          <Avatar name={name} avatarUrl={member.avatarUrl} size="xl" eager />
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-3xl font-bold text-ink sm:text-4xl">
              {name}
            </h1>
            <p className="mt-1 font-mono text-sm text-ink/70">
              @{member.username ?? ""} · {roleLabel(member.role)}
              {joined ? <> · Member since {joined}</> : null}
            </p>
            {member.bio ? (
              <p className="mt-4 max-w-[65ch] whitespace-pre-wrap text-base text-ink/85">
                {member.bio}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-3">
              <span className="rounded-full border border-ink bg-card px-3 py-1.5 font-mono text-xs text-ink">
                {member.publishedIdeas ?? 0} published ideas
              </span>
              <span className="rounded-full border border-ink bg-card px-3 py-1.5 font-mono text-xs text-ink">
                {member.votesReceived ?? 0} votes received
              </span>
            </div>
          </div>
          {isOwner ? (
            <Button
              asChild
              className="border border-ink bg-ink text-cream hover:bg-ink/85"
            >
              <Link to="/profile">Edit profile</Link>
            </Button>
          ) : null}
        </div>
      </section>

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
