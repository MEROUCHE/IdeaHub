import { describe, expect, it } from "vitest"
import { loginSchema, registerSchema } from "@/features/auth/schemas"

const VALID_REGISTER = {
  username: "amina.kaci-1",
  email: "amina@example.com",
  password: "password123",
  fullName: "Amina Kaci",
}

describe("loginSchema", () => {
  it("accepts valid input and trims the identifier", () => {
    const parsed = loginSchema.parse({
      identifier: "  amina  ",
      password: "password123",
    })

    expect(parsed.identifier).toBe("amina")
  })

  it("rejects a blank identifier", () => {
    expect(
      loginSchema.safeParse({ identifier: "   ", password: "x" }).success,
    ).toBe(false)
  })

  it("rejects an empty password", () => {
    expect(
      loginSchema.safeParse({ identifier: "amina", password: "" }).success,
    ).toBe(false)
  })
})

describe("registerSchema", () => {
  it("accepts valid input", () => {
    expect(registerSchema.safeParse(VALID_REGISTER).success).toBe(true)
  })

  it("accepts input without a full name", () => {
    const { fullName: _fullName, ...withoutFullName } = VALID_REGISTER

    expect(registerSchema.safeParse(withoutFullName).success).toBe(true)
  })

  it("rejects a short username", () => {
    expect(
      registerSchema.safeParse({ ...VALID_REGISTER, username: "ab" }).success,
    ).toBe(false)
  })

  it("rejects a username with bad characters", () => {
    expect(
      registerSchema.safeParse({ ...VALID_REGISTER, username: "bad name!" })
        .success,
    ).toBe(false)
  })

  it("rejects a bad email", () => {
    expect(
      registerSchema.safeParse({ ...VALID_REGISTER, email: "not-an-email" })
        .success,
    ).toBe(false)
  })

  it("rejects a 7-character password", () => {
    expect(
      registerSchema.safeParse({ ...VALID_REGISTER, password: "1234567" })
        .success,
    ).toBe(false)
  })

  it("rejects a 73-character password", () => {
    expect(
      registerSchema.safeParse({
        ...VALID_REGISTER,
        password: "a".repeat(73),
      }).success,
    ).toBe(false)
  })
})
