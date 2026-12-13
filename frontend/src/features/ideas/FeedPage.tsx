import { useEffect, useRef } from "react"
import { Link, useLocation, useNavigate } from "react-router"
import { toast } from "sonner"
import EmptyState from "@/components/EmptyState"
import ErrorState from "@/components/ErrorState"
import IdeaCard from "@/components/IdeaCard"
import Pagination from "@/components/Pagination"
import { Button } from "@/components/ui/button"
import { ListSkeleton } from "@/components/skeletons"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import CategoryChips from "@/features/ideas/CategoryChips"
import FeedToolbar from "@/features/ideas/FeedToolbar"
import { useFeedParams } from "@/features/ideas/feedParams"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useIdeasFeed } from "@/features/ideas/useIdeasFeed"
import { useToggleVote } from "@/features/ideas/useToggleVote"
import { useDocumentTitle } from "@/lib/useDocumentTitle"

function FeedPage() {
  useDocumentTitle("IdeaHub")

  const { params, apiParams, setParams, clearFilters } = useFeedParams()
  const { user, isLoading: userLoading } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const feed = useIdeasFeed(viewerId, apiParams)
  const toggleVote = useToggleVote()
  const navigate = useNavigate()
  const location = useLocation()

  const handleToggleVote = (ideaId: number, hasVoted: boolean) => {
    if (userLoading) {
      return
    }
    if (!user) {
      toast.error("Log in to vote.")
      const next = encodeURIComponent(
        `${location.pathname}${location.search}`,
      )
      void navigate(`/login?next=${next}`)
      return
    }
    if (toggleVote.pendingIds.has(ideaId)) {
      return
    }
    toggleVote.mutate({ ideaId, hasVoted })
  }

  const listRef = useRef<HTMLDivElement>(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const reduceMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    listRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    })
  }, [params.page, params.q, params.category, params.sort])

  const hasActiveFilters =
    params.q !== "" || params.category !== null || params.sort !== "popular"

  const ideas = feed.data?.content ?? []
  const totalPages = feed.data?.totalPages ?? 0

  return (
    <div>
      <h1 className="font-serif text-4xl font-bold text-ink sm:text-5xl">
        Community ideas
      </h1>
      <p className="mt-2 text-ink/70">Proposals from the CSCC community.</p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <FeedToolbar
          searchValue={params.q}
          onSearchChange={(q) => setParams({ q })}
          sort={params.sort}
          onSortChange={(sort) => setParams({ sort })}
        />
        <CategoryChips
          value={params.category}
          onChange={(category) => setParams({ category })}
        />
      </div>

      <div ref={listRef} className="mt-8 scroll-mt-4">
        {feed.isPending ? (
          <ListSkeleton count={3} />
        ) : feed.isError ? (
          <ErrorState onRetry={() => void feed.refetch()} />
        ) : ideas.length === 0 ? (
          hasActiveFilters ? (
            <EmptyState
              title="No ideas found"
              description="Try a different search or category."
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearFilters}
                  className="border-ink bg-white text-ink hover:bg-lavender"
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="No ideas yet"
              description="Be the first to propose one."
              action={
                <Button
                  asChild
                  className="border border-ink bg-ink text-cream hover:bg-ink/85"
                >
                  <Link to="/ideas/new">Propose an idea</Link>
                </Button>
              }
            />
          )
        ) : (
          <>
            <div className="space-y-4">
              {ideas.map((idea, index) => (
                <IdeaCard
                  key={idea.id ?? index}
                  idea={idea}
                  votePending={toggleVote.pendingIds.has(idea.id ?? -1)}
                  onToggleVote={handleToggleVote}
                />
              ))}
            </div>
            <div className="mt-8">
              <Pagination
                page={params.page - 1}
                totalPages={totalPages}
                onPageChange={(page) => setParams({ page: page + 1 })}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default FeedPage
