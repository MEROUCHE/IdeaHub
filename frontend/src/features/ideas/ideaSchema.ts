import { z } from "zod"

export const ideaSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(120, "Title must be at most 120 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(5000, "Description must be at most 5000 characters."),
  category: z.enum(
    ["PROJECT", "EVENT", "EDUCATION", "COMMUNITY", "OTHER"],
    { error: "Choose a category." },
  ),
})

export type IdeaFormValues = z.infer<typeof ideaSchema>
