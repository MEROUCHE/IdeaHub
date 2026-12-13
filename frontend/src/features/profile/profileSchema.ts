import { z } from "zod"
import { usernameSchema } from "@/features/auth/schemas"

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:"
  } catch {
    return false
  }
}

export const profileSchema = z.object({
  username: usernameSchema,
  fullName: z
    .string()
    .trim()
    .max(100, "Full name must be at most 100 characters."),
  bio: z.string().trim().max(500, "Biography must be at most 500 characters."),
  avatarUrl: z
    .string()
    .trim()
    .max(500, "Avatar URL must be at most 500 characters.")
    .refine((value) => value === "" || isHttpsUrl(value), {
      message: "Avatar URL must start with https://",
    }),
})

export type ProfileFormValues = z.infer<typeof profileSchema>

export interface ProfileRequestBody {
  username: string
  fullName: string | null
  bio: string | null
  avatarUrl: string | null
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

export function toProfileRequestBody(
  values: ProfileFormValues,
): ProfileRequestBody {
  return {
    username: values.username.trim(),
    fullName: emptyToNull(values.fullName),
    bio: emptyToNull(values.bio),
    avatarUrl: emptyToNull(values.avatarUrl),
  }
}
