import IdeaCardSkeleton from "@/components/skeletons/IdeaCardSkeleton"

interface ListSkeletonProps {
  count: number
}

function ListSkeleton({ count }: ListSkeletonProps) {
  return (
    <div className="motion-fade-in space-y-4">
      {Array.from({ length: count }, (_, index) => (
        <IdeaCardSkeleton key={index} />
      ))}
    </div>
  )
}

export default ListSkeleton
