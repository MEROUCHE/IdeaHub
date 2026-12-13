import { z } from "zod"

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Write a comment first.")
    .max(1000, "Comment must be at most 1000 characters."),
})

export type CommentValues = z.infer<typeof commentSchema>
