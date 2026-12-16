import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useScrollToList } from "@/lib/useScrollToList"

function ScrollTarget({ scrollKey }: { scrollKey: number }) {
  const ref = useScrollToList<HTMLDivElement>([scrollKey])
  return <div ref={ref} data-testid="target" />
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe("useScrollToList", () => {
  it("skips the first render and scrolls smoothly when the key changes", () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({ matches: false }),
    )

    const { rerender } = render(<ScrollTarget scrollKey={1} />)
    expect(scrollIntoView).not.toHaveBeenCalled()

    rerender(<ScrollTarget scrollKey={2} />)
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    })
  })

  it("uses instant scrolling when reduced motion is requested", () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({ matches: true }),
    )

    const { rerender } = render(<ScrollTarget scrollKey={1} />)
    rerender(<ScrollTarget scrollKey={2} />)

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "auto",
      block: "start",
    })
  })
})
