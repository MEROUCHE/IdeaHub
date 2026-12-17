import { useLayoutEffect, useRef, type RefObject } from "react"

interface FlipOptions {
  highlightId?: string | number | null
  onHighlightHandled?: () => void
}

export function useFlipList(
  containerRef: RefObject<HTMLElement | null>,
  orderKey: string,
  options: FlipOptions = {},
) {
  const previousRef =
    useRef<{ key: string; rects: Map<string, DOMRect> } | null>(null)
  const { highlightId: highlightOption, onHighlightHandled } = options

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return
    const rects = new Map<string, DOMRect>()
    const elements = new Map<string, HTMLElement>()
    for (const child of Array.from(container.children)) {
      const el = child as HTMLElement
      const id = el.getAttribute("data-flip-id")
      if (id != null) {
        elements.set(id, el)
        rects.set(id, el.getBoundingClientRect())
      }
    }
    const previous = previousRef.current
    previousRef.current = { key: orderKey, rects }
    if (!previous || previous.key === orderKey) return

    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const highlightId =
      highlightOption == null ? null : String(highlightOption)
    let highlightedAnimation: Animation | null = null
    elements.forEach((element, id) => {
      const previousRect = previous.rects.get(id)
      const rect = rects.get(id)
      if (!previousRect || !rect) return
      const delta = previousRect.top - rect.top
      if (delta === 0 || Math.abs(delta) > 2000) return
      if (reduced || typeof element.animate !== "function") return
      const animation = element.animate(
        [
          { transform: `translateY(${delta}px)` },
          { transform: "translateY(0px)" },
        ],
        { duration: 250, easing: "ease-out" },
      )
      if (id === highlightId) {
        highlightedAnimation = animation
      }
    })
    if (highlightId != null && (highlightedAnimation || !reduced)) {
      const element = elements.get(highlightId)
      const rect = rects.get(highlightId)
      const moved =
        highlightedAnimation != null ||
        (rect != null &&
          previous.rects.get(highlightId) != null &&
          previous.rects.get(highlightId)!.top !== rect.top)
      if (element && rect && moved) {
        element.classList.add("motion-highlight")
        window.setTimeout(
          () => element.classList.remove("motion-highlight"),
          1000,
        )
        const scrollIfNeeded = () => {
          const current = element.getBoundingClientRect()
          if (current.top < 0 || current.bottom > window.innerHeight) {
            element.scrollIntoView({
              block: "nearest",
              behavior: reduced ? "auto" : "smooth",
            })
          }
        }
        const finishedAnimation =
          highlightedAnimation as Animation | null
        if (finishedAnimation?.finished) {
          finishedAnimation.finished
            .then(scrollIfNeeded)
            .catch(() => undefined)
        } else {
          scrollIfNeeded()
        }
      }
    }
    onHighlightHandled?.()
  }, [containerRef, orderKey, highlightOption, onHighlightHandled])
}
