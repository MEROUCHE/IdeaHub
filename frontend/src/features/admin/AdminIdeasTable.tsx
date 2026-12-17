import { ArrowUpRight, Pin } from "lucide-react"
import { Link } from "react-router"
import AuthorLink from "@/components/AuthorLink"
import StatusBadge from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import type { AdminIdeaSummary } from "@/features/admin/useAdminIdeas"
import { CATEGORY_INFO } from "@/lib/categories"
import { displayName, formatDate } from "@/lib/format"

interface AdminIdeasTableProps {
  ideas: AdminIdeaSummary[]
}

function AdminIdeasTable({ ideas }: AdminIdeasTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="bg-lavender">
            <th scope="col" className="px-4 py-3 text-sm font-medium text-ink">
              Proposal
            </th>
            <th scope="col" className="px-4 py-3 text-sm font-medium text-ink">
              Status
            </th>
            <th scope="col" className="px-4 py-3 text-sm font-medium text-ink">
              Submitted
            </th>
            <th scope="col" className="px-4 py-3 text-sm font-medium text-ink">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10">
          {ideas.map((idea, index) => (
            <tr
              key={idea.id}
              className="motion-rise-in"
              style={
                index < 6 ? { animationDelay: `${index * 30}ms` } : undefined
              }
            >
              <td className="px-4 py-4">
                <p className="font-bold text-ink">
                  {idea.title ?? ""}
                  {idea.isFeatured ? (
                    <Pin
                      className="mb-0.5 ml-1.5 inline size-4 text-ink"
                      aria-hidden="true"
                    />
                  ) : null}
                </p>
                <p className="mt-0.5 text-sm text-ink/70">
                  <AuthorLink
                    authorId={idea.author?.id}
                    name={displayName(idea.author ?? {})}
                    className="text-sm"
                  />{" "}
                  ·{" "}
                  {idea.category
                    ? CATEGORY_INFO[idea.category].pluralLabel
                    : ""}
                </p>
              </td>
              <td className="px-4 py-4">
                {idea.status ? <StatusBadge status={idea.status} /> : null}
              </td>
              <td className="px-4 py-4 text-sm text-ink/70">
                {formatDate(idea.createdAt ?? "")}
              </td>
              <td className="px-4 py-4">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-10 border-ink bg-white text-ink hover:bg-lavender"
                >
                  <Link to={`/admin/ideas/${idea.id ?? 0}`}>
                    Review
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default AdminIdeasTable
