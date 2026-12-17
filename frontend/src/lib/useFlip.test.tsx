import { cleanup, render } from "@testing-library/react"
import { useRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useFlipList } from "@/lib/useFlip"

const animateMock = vi.fn((..._args: unknown[]) => ({
  finished: Promise.resolve(),
  cancel: vi.fn(),
}))
const scrollMock = vi.fn()
let reducedMotion = false
let topOffset = 0

function Harness({
  ids,
  highlightId = null,
}: {
  ids: string[]
  highlightId?: string | null
}) {
  const ref = useRef<HTMLDivElement>(null)
  useFlipList(ref, ids.join(","), { highlightId })
  return (
    <div ref={ref}>
      {ids.map((id) => (
        <div key={id} data-flip-id={id}>
          {id}
        </div>
      ))}
    </div>
  )
}

function mockRects() {
  Element.prototype.getBoundingClientRect = function (
    this: Element,
  ): DOMRect {
    const siblings = this.parentElement
      ? Array.from(this.parentElement.children)
      : []
    const index = siblings.indexOf(this)
    const top = topOffset + index * 100
    return {
      x: 0,
      y: top,
      width: 100,
      height: 50,
      top,
      right: 100,
      bottom: top + 50,
      left: 0,
      toJSON: () => ({}),
    } as DOMRect
  }
}

beforeEach(() => {
  animateMock.mockClear()
  scrollMock.mockClear()
  reducedMotion = false
  topOffset = 0
  mockRects()
  Element.prototype.animate = animateMock as unknown as (
    this: Element,
    ...args: unknown[]
  ) => Animation
  Element.prototype.scrollIntoView = scrollMock as (
    this: Element,
    ...args: unknown[]
  ) => void
  window.matchMedia = ((query: string) => ({
    matches: reducedMotion,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe("useFlipList", () => {
  it("does not animate on first render", () => {
    render(<Harness ids={["a", "b"]} />)

    expect(animateMock).not.toHaveBeenCalled()
  })

  it("animates with a translateY delta when the same ids change order", () => {
    const { rerender } = render(<Harness ids={["a", "b"]} />)
    rerender(<Harness ids={["b", "a"]} />)

    expect(animateMock).toHaveBeenCalled()
    const calls = animateMock.mock.calls as unknown[][]
    const bCall = calls.find(
      (call) =>
        Array.isArray(call[0]) &&
        (call[0] as { transform?: string }[])[0]?.transform ===
          "translateY(100px)",
    )
    expect(bCall).toBeTruthy()
    expect(bCall?.[0]).toEqual([
      { transform: "translateY(100px)" },
      { transform: "translateY(0px)" },
    ])
    expect(bCall?.[1]).toMatchObject({ duration: 250, easing: "ease-out" })
  })

  it("does not animate when the id set changes completely", () => {
    const { rerender } = render(<Harness ids={["a", "b"]} />)
    rerender(<Harness ids={["c", "d"]} />)

    expect(animateMock).not.toHaveBeenCalled()
  })

  it("does not animate when reduced motion is on", () => {
    const { rerender } = render(<Harness ids={["a", "b"]} />)
    reducedMotion = true
    rerender(<Harness ids={["b", "a"]} />)

    expect(animateMock).not.toHaveBeenCalled()
  })

  it("does not animate when element.animate does not exist", () => {
    const { rerender } = render(<Harness ids={["a", "b"]} />)
    // @ts-expect-error testing the missing-API guard
    Element.prototype.animate = undefined
    rerender(<Harness ids={["b", "a"]} />)

    expect(animateMock).not.toHaveBeenCalled()
  })

  it("adds the highlight class to the moved highlighted card and removes it after 1s", () => {
    vi.useFakeTimers()
    const { rerender, container } = render(
      <Harness ids={["a", "b"]} highlightId="b" />,
    )
    rerender(<Harness ids={["b", "a"]} highlightId="b" />)

    const moved = container.querySelector('[data-flip-id="b"]')
    expect(moved?.classList.contains("motion-highlight")).toBe(true)
    vi.advanceTimersByTime(1000)
    expect(moved?.classList.contains("motion-highlight")).toBe(false)
    vi.useRealTimers()
  })

  it("scrolls the highlighted card into view only when it ends outside the viewport", async () => {
    topOffset = 1000
    const first = render(<Harness ids={["a", "b"]} highlightId="b" />)
    first.rerender(<Harness ids={["b", "a"]} highlightId="b" />)
    await vi.waitFor(() =>
      expect(scrollMock).toHaveBeenCalledWith({
        block: "nearest",
        behavior: "smooth",
      }),
    )
    first.unmount()

    scrollMock.mockClear()
    topOffset = 0
    const second = render(<Harness ids={["a", "b"]} highlightId="b" />)
    second.rerender(<Harness ids={["b", "a"]} highlightId="b" />)
    expect(scrollMock).not.toHaveBeenCalled()
  })
})
