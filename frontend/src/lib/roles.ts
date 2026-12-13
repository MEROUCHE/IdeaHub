import type { components } from "@/api/schema"

export type Role = NonNullable<components["schemas"]["UserDto"]["role"]>

export function roleLabel(role: Role | null | undefined): string {
  return role === "ADMIN" ? "Owner" : "Member"
}
