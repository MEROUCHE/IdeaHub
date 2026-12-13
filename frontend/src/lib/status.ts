import type { components } from "@/api/schema"

export type IdeaStatus = NonNullable<
  components["schemas"]["AdminIdeaSummary"]["status"]
>

export type StatusTone = "amber" | "green" | "red" | "gray"

export interface StatusInfo {
  label: string
  tone: StatusTone
}

export const STATUSES: Record<IdeaStatus, StatusInfo> = {
  PENDING: { label: "Pending", tone: "amber" },
  APPROVED: { label: "Approved", tone: "green" },
  REJECTED: { label: "Rejected", tone: "red" },
  ARCHIVED: { label: "Archived", tone: "gray" },
}

export const STATUS_ORDER: readonly IdeaStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "ARCHIVED",
]
