export function safeNext(value: unknown): string {
  if (typeof value !== "string") {
    return "/"
  }
  if (!value.startsWith("/")) {
    return "/"
  }
  if (value.startsWith("//")) {
    return "/"
  }
  if (value.includes("://") || value.includes("\\")) {
    return "/"
  }
  return value
}
