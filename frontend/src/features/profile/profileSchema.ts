import { z } from "zod"
import { usernameSchema } from "@/features/auth/schemas"
import {
  PROFILE_BIO_MAX_LENGTH,
  PROFILE_FULL_NAME_MAX_LENGTH,
} from "@/lib/fieldLimits"

export const profileSchema = z.object({
  username: usernameSchema,
  fullName: z
    .string()
    .trim()
    .max(
      PROFILE_FULL_NAME_MAX_LENGTH,
      `Full name must be at most ${PROFILE_FULL_NAME_MAX_LENGTH} characters.`,
    ),
  bio: z
    .string()
    .trim()
    .max(
      PROFILE_BIO_MAX_LENGTH,
      `Biography must be at most ${PROFILE_BIO_MAX_LENGTH} characters.`,
    ),
})

export type ProfileFormValues = z.infer<typeof profileSchema>

export interface ProfileRequestBody {
  username: string
  fullName: string | null
  bio: string | null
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
  }
}
