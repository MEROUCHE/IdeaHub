import IdeaCard, { type IdeaSummary } from "@/components/IdeaCard"
import Pagination from "@/components/Pagination"
import VoteButton from "@/components/VoteButton"

const FEATURED_IDEA: IdeaSummary = {
  id: 1,
  title: "A shared library of CSCC learning resources",
  excerpt:
    "Organize the tutorials, cheat sheets and project guides that members already share in chat. Start with a small, searchable catalog and ask each contributor to explain when a resource is useful.",
  category: "EDUCATION",
  author: { id: 1, username: "amina", fullName: "Amina Kaci" },
  publishedAt: "2026-12-11T12:00:00.000Z",
  voteCount: 6,
  commentCount: 1,
  isFeatured: true,
  hasVoted: false,
}

const NORMAL_IDEA: IdeaSummary = {
  ...FEATURED_IDEA,
  id: 2,
  isFeatured: false,
  category: "COMMUNITY",
  author: { id: 2, username: "samir", fullName: "Samir Bellkacem" },
  commentCount: 2,
}

const LONG_IDEA: IdeaSummary = {
  ...NORMAL_IDEA,
  id: 3,
  title:
    "A very long title about organizing every single workshop, tutorial, and piece of community learning material into one searchable place",
  excerpt:
    "This excerpt is intentionally long so the two line clamp can be compared with the mockups, covering tutorials, cheat sheets, project guides, workshop notes, and every other resource the community members already share in chat each week.",
  category: "PROJECT",
}

function IdeaCardShowcase() {
  return (
    <div className="space-y-6">
      <IdeaCard idea={FEATURED_IDEA} onToggleVote={() => undefined} />
      <IdeaCard idea={NORMAL_IDEA} onToggleVote={() => undefined} />
      <IdeaCard idea={LONG_IDEA} onToggleVote={() => undefined} />
      <IdeaCard
        idea={{ ...NORMAL_IDEA, id: 4, hasVoted: true, voteCount: 7 }}
        onToggleVote={() => undefined}
      />
      <IdeaCard
        idea={{ ...NORMAL_IDEA, id: 5 }}
        votePending
        onToggleVote={() => undefined}
      />
      <div className="flex flex-wrap items-center gap-4">
        <VoteButton
          count={6}
          hasVoted={false}
          disabled
          disabledReason="Log in to vote"
          onToggle={() => undefined}
        />
        <span className="font-mono text-xs text-ink/70">
          disabled with reason (hover title)
        </span>
      </div>
      <Pagination page={1} totalPages={3} onPageChange={() => undefined} />
    </div>
  )
}

export default IdeaCardShowcase
