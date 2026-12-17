import { CATEGORY_INFO, type Category } from "@/lib/categories"
import { cn } from "@/lib/utils"

interface CategoryTagProps {
  category: Category
  className?: string
}

function CategoryTag({ category, className }: CategoryTagProps) {
  const info = CATEGORY_INFO[category]
  const Icon = info.icon

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-ink bg-white px-2.5 py-1 font-mono text-xs text-ink transition-colors",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {info.label}
    </span>
  )
}

export default CategoryTag
