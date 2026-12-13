const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
})

export function formatDate(iso: string): string {
  if (!iso) {
    return ""
  }
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return ""
  }
  return DATE_FORMATTER.format(date)
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return ""
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase()
  }
  const first = words[0].charAt(0)
  const last = words[words.length - 1].charAt(0)
  return `${first}${last}`.toUpperCase()
}

import type { components } from "@/api/schema"

export type AuthorName = Omit<
  components["schemas"]["AuthorDto"],
  "fullName" | "username" | "avatarUrl"
> & {
  fullName?: string | null
  username?: string | null
  avatarUrl?: string | null
}

export function displayName(author: AuthorName): string {
  const fullName = author.fullName?.trim() ?? ""
  if (fullName) {
    return fullName
  }
  return author.username?.trim() ?? ""
}
