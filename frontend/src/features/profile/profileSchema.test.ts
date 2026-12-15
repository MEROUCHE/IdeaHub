import { describe, expect, it } from "vitest"
import {
  profileSchema,
  toProfileRequestBody,
} from "@/features/profile/profileSchema"

const VALID = {
  username: "amina",
  fullName: "Amina Kaci",
  bio: "Software engineer",
}

describe("profileSchema", () => {
  it("accepts valid input", () => {
    expect(profileSchema.safeParse(VALID).success).toBe(true)
  })

  it("accepts empty optional fields", () => {
    expect(
      profileSchema.safeParse({
        username: "amina",
        fullName: "",
        bio: "",
      }).success,
    ).toBe(true)
  })

  it("rejects a 2-character username", () => {
    expect(
      profileSchema.safeParse({ ...VALID, username: "ab" }).success,
    ).toBe(false)
  })

  it("rejects a username with bad characters", () => {
    expect(
      profileSchema.safeParse({ ...VALID, username: "bad name!" }).success,
    ).toBe(false)
  })

  it("rejects a 101-character full name", () => {
    expect(
      profileSchema.safeParse({ ...VALID, fullName: "a".repeat(101) }).success,
    ).toBe(false)
  })

  it("rejects a 501-character bio", () => {
    expect(
      profileSchema.safeParse({ ...VALID, bio: "a".repeat(501) }).success,
    ).toBe(false)
  })
})

describe("toProfileRequestBody", () => {
  it("turns empty optional fields into null and omits avatarUrl", () => {
    const body = toProfileRequestBody({
      username: "amina",
      fullName: "",
      bio: "",
    })
    expect(body).toEqual({
      username: "amina",
      fullName: null,
      bio: null,
    })
    expect(body).not.toHaveProperty("avatarUrl")
  })

  it("keeps non-empty trimmed values", () => {
    expect(toProfileRequestBody(VALID)).toEqual(VALID)
  })
})
