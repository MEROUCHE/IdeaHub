import { describe, expect, it } from "vitest"
import { ApiError } from "@/api/client"
import { getAuthFieldErrors } from "@/features/auth/errors"

describe("getAuthFieldErrors", () => {
  it("maps the errors map from a 400 response", () => {
    const error = new ApiError({
      status: 400,
      title: "Bad request",
      detail: "Validation failed",
      errors: { username: "Username is taken.", email: "Email is invalid." },
    })

    const result = getAuthFieldErrors(error)

    expect(result.fieldErrors).toEqual({
      username: "Username is taken.",
      email: "Email is invalid.",
    })
    expect(result.message).toBe("Validation failed")
  })

  it("attaches a 409 username duplicate to the username field", () => {
    const error = new ApiError({
      status: 409,
      title: "Conflict",
      detail: "Username already exists.",
    })

    const result = getAuthFieldErrors(error)

    expect(result.fieldErrors).toEqual({
      username: "Username already exists.",
    })
    expect(result.message).toBe("Username already exists.")
  })

  it("attaches a 409 email duplicate to the email field", () => {
    const error = new ApiError({
      status: 409,
      title: "Conflict",
      detail: "Email already exists.",
    })

    const result = getAuthFieldErrors(error)

    expect(result.fieldErrors).toEqual({
      email: "Email already exists.",
    })
  })

  it("returns a generic fallback for non-ApiError values", () => {
    const result = getAuthFieldErrors(new Error("boom"))

    expect(result.fieldErrors).toEqual({})
    expect(result.message).toBe("Something went wrong. Please try again.")
  })
})
