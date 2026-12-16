import { useEffect, useState } from "react"

export const SEARCH_DEBOUNCE_MS = 300

export function useDebouncedSearchValue(
  value: string,
  onChange: (value: string) => void,
  delay = SEARCH_DEBOUNCE_MS,
) {
  const [localValue, setLocalValue] = useState(value)
  const [previousValue, setPreviousValue] = useState(value)

  if (previousValue !== value) {
    setPreviousValue(value)
    setLocalValue(value)
  }

  useEffect(() => {
    if (localValue === value) {
      return
    }
    const timeout = setTimeout(() => {
      onChange(localValue)
    }, delay)
    return () => {
      clearTimeout(timeout)
    }
  }, [localValue, value, onChange, delay])

  return { value: localValue, setValue: setLocalValue }
}
