import { describe, expect, it } from "vitest"
import {
  profileSchema,
  toProfileRequestBody,
} from "@/features/profile/profileSchema"

const VALID = {
  username: "amina",
  fullName: "Amina Kaci",
  bio: "Software engineer",
  avatarUrl: "https://example.com/avatar.png",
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
        avatarUrl: "",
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

  it.each(["http://x.com/a.png", "ftp://x.com/a.png"])(
    "rejects a non-https avatar URL: %s",
    (avatarUrl) => {
      expect(
        profileSchema.safeParse({ ...VALID, avatarUrl }).success,
      ).toBe(false)
    },
  )

  it("accepts an uppercase HTTPS avatar URL", () => {
    expect(
      profileSchema.safeParse({ ...VALID, avatarUrl: "HTTPS://x.com/a.png" })
        .success,
    ).toBe(true)
  })
})

describe("toProfileRequestBody", () => {
  it("turns empty optional fields into null", () => {
    expect(
      toProfileRequestBody({
        username: "amina",
        fullName: "",
        bio: "",
        avatarUrl: "",
      }),
    ).toEqual({
      username: "amina",
      fullName: null,
      bio: null,
      avatarUrl: null,
    })
  })

  it("keeps non-empty trimmed values", () => {
    expect(toProfileRequestBody(VALID)).toEqual(VALID)
  })
})
