import { Link } from "react-router"
import { cn } from "@/lib/utils"

interface AuthorLinkProps {
  authorId?: number | null
  name: string
  className?: string
}

function AuthorLink({ authorId, name, className }: AuthorLinkProps) {
  if (authorId == null) {
    return <span className={className}>{name}</span>
  }

  return (
    <Link
      to={`/members/${authorId}`}
      className={cn(
        "relative z-10 text-ink hover:underline focus-visible:outline-2 focus-visible:outline-brand",
        className,
      )}
    >
      {name}
    </Link>
  )
}

export default AuthorLink
