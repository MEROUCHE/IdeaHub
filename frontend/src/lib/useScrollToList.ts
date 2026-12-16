import { useEffect, useRef } from "react"

export function useScrollToList<T extends HTMLElement>(
  scrollKey: readonly (string | number | null | undefined)[],
) {
  const ref = useRef<T>(null)
  const isFirstRender = useRef(true)
  const key = JSON.stringify(scrollKey)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const reduceMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ref.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    })
  }, [key])

  return ref
}
