import { describe, expect, it } from "vitest"
import { displayName, formatDate, initials } from "@/lib/format"

describe("formatDate", () => {
  it("formats an ISO date as Dec 11, 2026", () => {
    expect(formatDate("2026-12-11T12:00:00.000Z")).toBe("Dec 11, 2026")
  })

  it("returns an empty string for an empty value", () => {
    expect(formatDate("")).toBe("")
  })

  it("returns an empty string for an invalid date", () => {
    expect(formatDate("not-a-date")).toBe("")
  })
})

describe("initials", () => {
  it("returns the first letters of the first and last words", () => {
    expect(initials("Amina Kaci")).toBe("AK")
  })

  it("uppercases lowercase names", () => {
    expect(initials("amina kaci")).toBe("AK")
  })

  it("returns the first two letters of a one-word name", () => {
    expect(initials("Samir")).toBe("SA")
  })

  it("ignores extra whitespace", () => {
    expect(initials("  Amina   Kaci  ")).toBe("AK")
  })

  it("returns an empty string for an empty name", () => {
    expect(initials("")).toBe("")
    expect(initials("   ")).toBe("")
  })
})

describe("displayName", () => {
  it("prefers the full name", () => {
    expect(
      displayName({ fullName: "Amina Kaci", username: "amina" }),
    ).toBe("Amina Kaci")
  })

  it("falls back to the username when fullName is null", () => {
    expect(displayName({ fullName: null, username: "amina" })).toBe("amina")
  })

  it("falls back to the username when fullName is empty", () => {
    expect(displayName({ fullName: "", username: "amina" })).toBe("amina")
    expect(displayName({ fullName: "   ", username: "amina" })).toBe("amina")
  })

  it("falls back to the username when fullName is missing", () => {
    expect(displayName({ username: "amina" })).toBe("amina")
  })

  it("returns an empty string when both names are missing", () => {
    expect(displayName({ fullName: null, username: null })).toBe("")
    expect(displayName({})).toBe("")
  })
})
