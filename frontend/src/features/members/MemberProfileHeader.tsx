import { Link } from "react-router"
import Avatar from "@/components/Avatar"
import { Button } from "@/components/ui/button"
import type { PublicProfileDto } from "@/features/members/useMember"
import { formatDate } from "@/lib/format"
import { roleLabel } from "@/lib/roles"

interface MemberProfileHeaderProps {
  member: PublicProfileDto
  name: string
  isOwner: boolean
}

function MemberProfileHeader({
  member,
  name,
  isOwner,
}: MemberProfileHeaderProps) {
  const joined = formatDate(member.memberSince ?? "")

  return (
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
          <p className="mt-4 max-w-[65ch] whitespace-pre-wrap text-base text-ink/85">
            {member.bio ? member.bio : "No bio yet."}
          </p>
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
  )
}

export default MemberProfileHeader
