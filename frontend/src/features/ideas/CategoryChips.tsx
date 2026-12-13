import { CATEGORIES, CATEGORY_INFO, type Category } from "@/lib/categories"
import { cn } from "@/lib/utils"

interface CategoryChipsProps {
  value: Category | null
  onChange: (category: Category | null) => void
}

const CHIP_BASE =
  "inline-flex min-h-[40px] items-center justify-center rounded-full border border-ink px-3.5 py-1.5 text-sm font-medium transition-colors"

function CategoryChips({ value, onChange }: CategoryChipsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        aria-pressed={value === null}
        onClick={() => onChange(null)}
        className={cn(
          CHIP_BASE,
          value === null
            ? "bg-ink text-cream"
            : "bg-white text-ink hover:bg-lavender",
        )}
      >
        All Ideas
      </button>
      {CATEGORIES.map((category) => {
        const active = value === category
        return (
          <button
            key={category}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(category)}
            className={cn(
              CHIP_BASE,
              active
                ? "bg-ink text-cream"
                : "bg-white text-ink hover:bg-lavender",
            )}
          >
            {CATEGORY_INFO[category].pluralLabel}
          </button>
        )
      })}
    </div>
  )
}

export default CategoryChips
