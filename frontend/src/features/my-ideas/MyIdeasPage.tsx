import { ArrowUpRight } from "lucide-react"
import { useEffect, useRef } from "react"
import { Link } from "react-router"
import EmptyState from "@/components/EmptyState"
import ErrorState from "@/components/ErrorState"
import PageHero from "@/components/PageHero"
import Pagination from "@/components/Pagination"
import { BoxesIllustration } from "@/components/illustrations"
import { Button } from "@/components/ui/button"
import { ListSkeleton } from "@/components/skeletons"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { viewerIdFromUser } from "@/features/ideas/keys"
import MyIdeaCard from "@/features/my-ideas/MyIdeaCard"
import StatusFilter from "@/features/my-ideas/StatusFilter"
import { useMyIdeasParams } from "@/features/my-ideas/myIdeasParams"
import { useMyIdeas } from "@/features/my-ideas/useMyIdeas"
import { useDocumentTitle } from "@/lib/useDocumentTitle"

function MyIdeasPage() {
  useDocumentTitle("My ideas - IdeaHub")

  const { user } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const { params, apiParams, setParams, showAll } = useMyIdeasParams()
  const myIdeas = useMyIdeas(viewerId, apiParams)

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
  }, [params.page, params.status])

  const ideas = myIdeas.data?.content ?? []
  const totalPages = myIdeas.data?.totalPages ?? 0
  const hasActiveFilter = params.status !== null

  return (
    <div>
      <PageHero
        title="My ideas"
        subtitle="Track your proposals and see what the owner decided."
        tone="lavender"
        illustration={<BoxesIllustration className="w-36" />}
        badge={
          <Button
            asChild
            className="border border-ink bg-ink text-cream hover:bg-ink/85"
          >
            <Link to="/ideas/new">
              Propose an idea
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <div className="mt-8">
        <StatusFilter
          value={params.status}
          onChange={(status) => setParams({ status })}
        />
      </div>

      <div ref={listRef} className="mt-6 scroll-mt-4">
        {myIdeas.isPending ? (
          <ListSkeleton count={3} />
        ) : myIdeas.isError ? (
          <ErrorState onRetry={() => void myIdeas.refetch()} />
        ) : ideas.length === 0 ? (
          hasActiveFilter ? (
            <EmptyState
              title="No ideas with this status."
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={showAll}
                  className="border-ink bg-white text-ink hover:bg-lavender"
                >
                  Show all
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="You haven't proposed any ideas yet."
              description="Share your first idea with the community."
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
                <MyIdeaCard
                  key={idea.id ?? index}
                  idea={idea}
                  viewerId={viewerId}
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

export default MyIdeasPage
