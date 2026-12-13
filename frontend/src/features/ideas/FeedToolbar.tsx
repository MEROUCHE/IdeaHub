import { Search } from "lucide-react"
import { useEffect, useState } from "react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { FeedSort } from "@/features/ideas/feedParams"

interface FeedToolbarProps {
  searchValue: string
  onSearchChange: (value: string) => void
  sort: FeedSort
  onSortChange: (sort: FeedSort) => void
}

function FeedToolbar({
  searchValue,
  onSearchChange,
  sort,
  onSortChange,
}: FeedToolbarProps) {
  const [localSearch, setLocalSearch] = useState(searchValue)
  const [previousSearchValue, setPreviousSearchValue] = useState(searchValue)

  if (previousSearchValue !== searchValue) {
    setPreviousSearchValue(searchValue)
    setLocalSearch(searchValue)
  }

  useEffect(() => {
    if (localSearch === searchValue) {
      return
    }
    const timeout = setTimeout(() => {
      onSearchChange(localSearch)
    }, 300)
    return () => {
      clearTimeout(timeout)
    }
  }, [localSearch, searchValue, onSearchChange])

  return (
    <>
      <div className="relative min-w-[200px] flex-1 sm:max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink/50"
          aria-hidden="true"
        />
        <Input
          value={localSearch}
          onChange={(event) => setLocalSearch(event.target.value)}
          placeholder="Search ideas"
          aria-label="Search ideas"
          className="h-11 rounded-[10px] border-ink bg-white pl-9"
        />
      </div>

      <Select
        value={sort}
        onValueChange={(value) => onSortChange(value as FeedSort)}
      >
        <SelectTrigger
          aria-label="Sort ideas"
          className="h-11 w-[180px] rounded-[10px] border-ink bg-white"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="popular">Most popular</SelectItem>
          <SelectItem value="recent">Most recent</SelectItem>
        </SelectContent>
      </Select>
    </>
  )
}

export default FeedToolbar
