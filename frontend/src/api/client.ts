export interface ProblemDetail {
  status: number
  title: string
  detail: string
  errors?: Record<string, string>
}

export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly detail: string
  readonly errors?: Record<string, string>
  readonly path: string
  readonly method: string

  constructor(problem: ProblemDetail, path = "", method = "") {
    super(problem.detail || problem.title || "Request failed")
    this.name = "ApiError"
    this.status = problem.status
    this.title = problem.title
    this.detail = problem.detail
    this.errors = problem.errors
    this.path = path
    this.method = method
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function parseProblem(value: unknown, fallbackStatus: number): ProblemDetail {
  if (!isRecord(value)) {
    return { status: fallbackStatus, title: "", detail: "" }
  }
  const errors: Record<string, string> = {}
  if (isRecord(value.errors)) {
    for (const [field, message] of Object.entries(value.errors)) {
      if (typeof message === "string") {
        errors[field] = message
      }
    }
  }
  return {
    status: typeof value.status === "number" ? value.status : fallbackStatus,
    title: typeof value.title === "string" ? value.title : "",
    detail: typeof value.detail === "string" ? value.detail : "",
    errors: Object.keys(errors).length > 0 ? errors : undefined,
  }
}

interface RequestPayload {
  body?: unknown
  formData?: FormData
}

async function request<T>(
  method: string,
  path: string,
  payload: RequestPayload = {},
): Promise<T> {
  const { body, formData } = payload
  const hasBody = body !== undefined
  const response = await fetch(`/api${path}`, {
    method,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(hasBody && !formData ? { "Content-Type": "application/json" } : {}),
    },
    body: formData ?? (hasBody ? JSON.stringify(body) : undefined),
  })

  if (response.status === 204) {
    // 204 responses have no body; callers use void for these endpoints.
    return undefined as T
  }

  const data: unknown = await response.json().catch(() => undefined)

  if (!response.ok) {
    throw new ApiError(parseProblem(data, response.status), path, method)
  }

  // The server payload is trusted to match the caller's generated DTO type.
  return data as T
}

export function get<T>(path: string): Promise<T> {
  return request<T>("GET", path)
}

export function post<T>(path: string, body?: unknown): Promise<T> {
  return request<T>("POST", path, { body })
}

export function postForm<T>(path: string, formData: FormData): Promise<T> {
  return request<T>("POST", path, { formData })
}

export function put<T>(path: string, body?: unknown): Promise<T> {
  return request<T>("PUT", path, { body })
}

export function del<T>(path: string): Promise<T> {
  return request<T>("DELETE", path)
}
