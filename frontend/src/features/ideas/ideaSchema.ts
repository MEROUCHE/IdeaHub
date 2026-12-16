import { z } from "zod"
import {
  IDEA_DESCRIPTION_MAX_LENGTH,
  IDEA_TITLE_MAX_LENGTH,
} from "@/lib/fieldLimits"

export const ideaSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(
      IDEA_TITLE_MAX_LENGTH,
      `Title must be at most ${IDEA_TITLE_MAX_LENGTH} characters.`,
    ),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(
      IDEA_DESCRIPTION_MAX_LENGTH,
      `Description must be at most ${IDEA_DESCRIPTION_MAX_LENGTH} characters.`,
    ),
  category: z.enum(
    ["PROJECT", "EVENT", "EDUCATION", "COMMUNITY", "OTHER"],
    { error: "Choose a category." },
  ),
})

export type IdeaFormValues = z.infer<typeof ideaSchema>
