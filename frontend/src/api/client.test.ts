import { File as NodeFile } from "node:buffer"
import { http, HttpResponse } from "msw"
import { FormData as UndiciFormData } from "undici"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ApiError, del, get, postForm } from "@/api/client"
import { server } from "@/test/server"

afterEach(() => {
  vi.unstubAllGlobals()
})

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

  it("postForm sends FormData without a manual Content-Type", async () => {
    let seenInit: RequestInit | undefined
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: string, init?: RequestInit) => {
        seenInit = init
        return new Response(JSON.stringify({ id: 42, username: "mehdi" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      }),
    )

    const formData = new UndiciFormData()
    formData.append(
      "file",
      new NodeFile(["x"], "avatar.png", { type: "image/png" }),
    )
    const result = await postForm<{ username?: string }>(
      "/profile/avatar",
      formData as unknown as FormData,
    )

    expect(result.username).toBe("mehdi")
    const headers = new Headers(seenInit?.headers)
    expect(headers.get("content-type")).toBeNull()
    expect(seenInit?.body).toBe(formData)
    expect(formData.get("file")).not.toBeNull()
  })

  it("postForm parses errors into an ApiError with path and method", async () => {
    server.use(
      http.post("*/api/profile/avatar", () =>
        HttpResponse.json(
          { status: 400, title: "Bad request", detail: "Invalid image" },
          { status: 400 },
        ),
      ),
    )

    const formData = new UndiciFormData()
    formData.append(
      "file",
      new NodeFile(["x"], "avatar.txt", { type: "text/plain" }),
    )

    const error: unknown = await postForm(
      "/profile/avatar",
      formData as unknown as FormData,
    ).catch(
      (caught: unknown) => caught,
    )
    expect(error).toBeInstanceOf(ApiError)
    if (error instanceof ApiError) {
      expect(error.status).toBe(400)
      expect(error.path).toBe("/profile/avatar")
      expect(error.method).toBe("POST")
    }
  })
})
