import { describe, expect, it } from "vitest"
import { safeNext } from "@/lib/safeNext"

describe("safeNext", () => {
  it("accepts internal paths with query strings", () => {
    expect(safeNext("/profile?x=1")).toBe("/profile?x=1")
    expect(safeNext("/profile")).toBe("/profile")
    expect(safeNext("/")).toBe("/")
  })

  it.each([
    ["protocol-relative URL", "//evil.com"],
    ["absolute URL", "https://evil.com"],
    ["javascript scheme", "javascript:alert(1)"],
    ["empty string", ""],
    ["backslash path", "/\\evil.com"],
    ["path with backslash", "/foo\\bar"],
    ["relative path", "profile"],
  ])("rejects a %s", (_label, value) => {
    expect(safeNext(value)).toBe("/")
  })

  it("rejects null and undefined", () => {
    expect(safeNext(null)).toBe("/")
    expect(safeNext(undefined)).toBe("/")
  })
})
