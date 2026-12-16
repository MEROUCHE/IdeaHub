import { describe, expect, it } from "vitest"
import { ApiError } from "@/api/client"
import { shouldRetryQuery } from "@/api/queryPolicy"

function apiError(status: number) {
  return new ApiError({ status, title: "Error", detail: "" })
}

describe("shouldRetryQuery", () => {
  it("does not retry 4xx API errors", () => {
    expect(shouldRetryQuery(0, apiError(400))).toBe(false)
    expect(shouldRetryQuery(0, apiError(404))).toBe(false)
    expect(shouldRetryQuery(0, apiError(499))).toBe(false)
  })

  it("retries 5xx API errors up to three attempts", () => {
    expect(shouldRetryQuery(0, apiError(500))).toBe(true)
    expect(shouldRetryQuery(2, apiError(503))).toBe(true)
    expect(shouldRetryQuery(3, apiError(503))).toBe(false)
  })

  it("retries unknown errors up to three attempts", () => {
    expect(shouldRetryQuery(0, new Error("network"))).toBe(true)
    expect(shouldRetryQuery(3, new Error("network"))).toBe(false)
  })
})
