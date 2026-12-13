import PageHero from "@/components/PageHero"
import { AdminPanelIllustration } from "@/components/illustrations"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import IdeaManagementCard from "@/features/admin/IdeaManagementCard"
import RecentCommentsCard from "@/features/admin/RecentCommentsCard"
import StatsBar from "@/features/admin/StatsBar"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useDocumentTitle } from "@/lib/useDocumentTitle"

function AdminDashboardPage() {
  useDocumentTitle("Admin dashboard - IdeaHub")
  const { user } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)

  return (
    <div>
      <PageHero
        title="Admin dashboard"
        subtitle="Review proposals and manage what goes live."
        tone="ink"
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-1 font-mono text-xs text-ink">
            <span className="size-1.5 rounded-full bg-ink" aria-hidden="true" />
            Live
          </span>
        }
        illustration={<AdminPanelIllustration className="w-36" />}
      />
      <StatsBar viewerId={viewerId} />
      <IdeaManagementCard viewerId={viewerId} />
      <RecentCommentsCard viewerId={viewerId} />
    </div>
  )
}

export default AdminDashboardPage
