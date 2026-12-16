import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  SEARCH_DEBOUNCE_MS,
  useDebouncedSearchValue,
} from "@/lib/useDebouncedSearchValue"

afterEach(() => {
  vi.useRealTimers()
})

describe("useDebouncedSearchValue", () => {
  it("debounces local changes and calls onChange after the delay", () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useDebouncedSearchValue("", onChange),
    )

    act(() => {
      result.current.setValue("lofi")
    })
    expect(result.current.value).toBe("lofi")

    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1)
    })
    expect(onChange).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(onChange).toHaveBeenCalledWith("lofi")
  })

  it("syncs the local value when the external value changes", () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedSearchValue(value, onChange),
      { initialProps: { value: "cafe" } },
    )

    act(() => {
      result.current.setValue("cafeteria")
    })
    rerender({ value: "" })

    expect(result.current.value).toBe("")
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    })
    expect(onChange).not.toHaveBeenCalled()
  })
})
