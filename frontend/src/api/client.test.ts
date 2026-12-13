import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"
import { ApiError, del, get } from "@/api/client"
import { server } from "@/test/server"

describe("api client", () => {
  it("turns a ProblemDetail response into an ApiError", async () => {
    server.use(
      http.get("*/api/broken", () =>
        HttpResponse.json(
          {
            status: 422,
            title: "Validation failed",
            detail: "Check the highlighted fields.",
            errors: { title: "Title is required" },
          },
          { status: 422 },
        ),
      ),
    )

    const error: unknown = await get("/broken").catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    if (error instanceof ApiError) {
      expect(error.status).toBe(422)
      expect(error.title).toBe("Validation failed")
      expect(error.detail).toBe("Check the highlighted fields.")
      expect(error.errors).toEqual({ title: "Title is required" })
      expect(error.message).toBe("Check the highlighted fields.")
      expect(error.path).toBe("/broken")
      expect(error.method).toBe("GET")
    }
  })

  it("returns undefined for a 204 response", async () => {
    server.use(
      http.delete("*/api/ideas/1", () => new HttpResponse(null, { status: 204 })),
    )

    const result: unknown = await del("/ideas/1")

    expect(result).toBeUndefined()
  })
})
