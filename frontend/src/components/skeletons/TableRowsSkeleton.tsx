interface TableRowsSkeletonProps {
  rows: number
  columns: number
}

function TableRowsSkeleton({ rows, columns }: TableRowsSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className="space-y-3 rounded-[14px] border border-ink bg-card p-4 shadow-hard motion-safe:animate-pulse"
    >
      {Array.from({ length: rows }, (_, rowIndex) => (
        <div key={rowIndex} className="flex items-center gap-3">
          {Array.from({ length: columns }, (_, columnIndex) => (
            <div
              key={columnIndex}
              data-skeleton-cell=""
              className={
                columnIndex === 0
                  ? "h-4 flex-[2] rounded bg-ink/10"
                  : "h-4 flex-1 rounded bg-ink/10"
              }
            />
          ))}
        </div>
      ))}
    </div>
  )
}

export default TableRowsSkeleton
