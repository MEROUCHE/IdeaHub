import { z } from "zod"
import { COMMENT_MAX_LENGTH } from "@/lib/fieldLimits"

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Write a comment first.")
    .max(
      COMMENT_MAX_LENGTH,
      `Comment must be at most ${COMMENT_MAX_LENGTH} characters.`,
    ),
})

export type CommentValues = z.infer<typeof commentSchema>
