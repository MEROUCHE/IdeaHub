import { z } from "zod"
import { PROFILE_FULL_NAME_MAX_LENGTH } from "@/lib/fieldLimits"

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email."),
  password: z.string().min(1, "Enter your password."),
})

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters.")
  .max(30, "Username must be at most 30 characters.")
  .regex(
    /^[A-Za-z0-9_.-]+$/,
    "Use letters, digits, underscore, dot, or hyphen.",
  )

export const registerSchema = z.object({
  username: usernameSchema,
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be at most 72 characters."),
  fullName: z
    .string()
    .trim()
    .max(
      PROFILE_FULL_NAME_MAX_LENGTH,
      `Full name must be at most ${PROFILE_FULL_NAME_MAX_LENGTH} characters.`,
    )
    .optional(),
})

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
