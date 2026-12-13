import { describe, expect, it } from "vitest"
import { ideaSchema } from "@/features/ideas/ideaSchema"

const VALID = {
  title: "Repair cafe",
  description: "A monthly cafe where students fix broken items together.",
  category: "COMMUNITY",
}

describe("ideaSchema", () => {
  it("accepts valid input and trims text fields", () => {
    const parsed = ideaSchema.parse({
      ...VALID,
      title: "  Repair cafe  ",
    })

    expect(parsed.title).toBe("Repair cafe")
    expect(parsed.category).toBe("COMMUNITY")
  })

  it("rejects a 2-character title", () => {
    expect(ideaSchema.safeParse({ ...VALID, title: "ab" }).success).toBe(false)
  })

  it("rejects a 121-character title", () => {
    expect(
      ideaSchema.safeParse({ ...VALID, title: "a".repeat(121) }).success,
    ).toBe(false)
  })

  it("rejects a 9-character description", () => {
    expect(
      ideaSchema.safeParse({ ...VALID, description: "123456789" }).success,
    ).toBe(false)
  })

  it("rejects a 5001-character description", () => {
    expect(
      ideaSchema.safeParse({ ...VALID, description: "a".repeat(5001) }).success,
    ).toBe(false)
  })

  it("rejects a missing category", () => {
    const { category: _category, ...withoutCategory } = VALID

    expect(ideaSchema.safeParse(withoutCategory).success).toBe(false)
  })
})
