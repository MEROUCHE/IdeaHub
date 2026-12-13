import {
  BookOpen,
  CalendarDays,
  FolderKanban,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react"

export type Category =
  | "PROJECT"
  | "EVENT"
  | "EDUCATION"
  | "COMMUNITY"
  | "OTHER"

export interface CategoryInfo {
  label: string
  pluralLabel: string
  icon: LucideIcon
}

export const CATEGORIES: readonly Category[] = [
  "PROJECT",
  "EVENT",
  "EDUCATION",
  "COMMUNITY",
  "OTHER",
]

export const CATEGORY_INFO: Record<Category, CategoryInfo> = {
  PROJECT: { label: "Project", pluralLabel: "Projects", icon: FolderKanban },
  EVENT: { label: "Event", pluralLabel: "Events", icon: CalendarDays },
  EDUCATION: { label: "Education", pluralLabel: "Education", icon: BookOpen },
  COMMUNITY: { label: "Community", pluralLabel: "Community", icon: Users },
  OTHER: { label: "Other", pluralLabel: "Other", icon: Sparkles },
}
