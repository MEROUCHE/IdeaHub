import { ShieldAlert, TriangleAlert } from "lucide-react"
import RejectionReasonNotice from "@/components/RejectionReasonNotice"
import type { IdeaStatus } from "@/lib/status"

function NoticeBox({
  icon,
  children,
}: {
  icon: "triangle"
  children: React.ReactNode
}) {
  const Icon = icon === "triangle" ? TriangleAlert : ShieldAlert
  return (
    <div className="flex gap-3 rounded-[10px] border border-ink bg-cream p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ink bg-peach text-ink">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="text-sm text-ink">{children}</div>
    </div>
  )
}

interface EditIdeaNoticeProps {
  status: IdeaStatus
  rejectionReason?: string | null
}

function EditIdeaNotice({ status, rejectionReason }: EditIdeaNoticeProps) {
  if (status === "REJECTED") {
    return (
      <div className="space-y-3">
        {rejectionReason ? (
          <RejectionReasonNotice reason={rejectionReason} />
        ) : null}
        <div className="flex items-center gap-2 border-l-4 border-ink bg-lavender px-4 py-3 text-sm text-ink">
          Saving sends it back for review.
        </div>
      </div>
    )
  }
  if (status === "APPROVED") {
    return (
      <NoticeBox icon="triangle">
        Saving your changes sends this idea back for review. It will leave the
        public feed until the owner approves it again.
      </NoticeBox>
    )
  }
  return null
}

export default EditIdeaNotice
