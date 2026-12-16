import { describe, expect, it } from "vitest"
import { ApiError } from "@/api/client"
import {
  applyOrderedFieldErrors,
  getProblemFieldErrors,
  orderedFieldErrors,
} from "@/lib/formErrors"

describe("getProblemFieldErrors", () => {
  it("returns the server field errors and detail", () => {
    const error = new ApiError({
      status: 400,
      title: "Validation failed",
      detail: "Check the fields.",
      errors: { title: "Title is required.", category: "Pick one." },
    })

    expect(getProblemFieldErrors(error, "Fallback")).toEqual({
      fieldErrors: { title: "Title is required.", category: "Pick one." },
      message: "Check the fields.",
    })
  })

  it("uses the fallback message for unknown errors", () => {
    expect(getProblemFieldErrors(new Error("boom"), "Fallback")).toEqual({
      fieldErrors: {},
      message: "Fallback",
    })
  })

  it("falls back to the title when detail is empty", () => {
    const error = new ApiError({
      status: 400,
      title: "Validation failed",
      detail: "",
    })

    expect(getProblemFieldErrors(error, "Fallback").message).toBe(
      "Validation failed",
    )
  })
})

describe("orderedFieldErrors", () => {
  it("keeps only present fields in the given order", () => {
    const result = orderedFieldErrors(
      { bio: "Too long.", username: "Taken.", other: "Ignored." },
      ["username", "fullName", "bio"],
    )

    expect(result).toEqual([
      { field: "username", message: "Taken." },
      { field: "bio", message: "Too long." },
    ])
  })

  it("returns an empty list when no known field has an error", () => {
    expect(orderedFieldErrors({ other: "Ignored." }, ["title"])).toEqual([])
  })
})

describe("applyOrderedFieldErrors", () => {
  it("sets errors in order and focuses only the first field when asked", () => {
    const calls: Array<{
      field: string
      message: string
      shouldFocus: boolean | undefined
    }> = []

    applyOrderedFieldErrors(
      { bio: "Too long.", username: "Taken." },
      ["username", "fullName", "bio"],
      (field, error, options) => {
        calls.push({
          field,
          message: error.message,
          shouldFocus: options?.shouldFocus,
        })
      },
      { focusFirst: true },
    )

    expect(calls).toEqual([
      { field: "username", message: "Taken.", shouldFocus: true },
      { field: "bio", message: "Too long.", shouldFocus: false },
    ])
  })

  it("does not request focus by default", () => {
    const shouldFocus: Array<boolean | undefined> = []

    applyOrderedFieldErrors(
      { title: "Required." },
      ["title"],
      (_field, _error, options) => {
        shouldFocus.push(options?.shouldFocus)
      },
    )

    expect(shouldFocus).toEqual([false])
  })
})
