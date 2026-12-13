import { CircleAlert } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"

function RouteErrorPage() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-ink bg-card px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full border border-ink bg-peach text-ink">
        <CircleAlert className="size-6" aria-hidden="true" />
      </span>
      <h1 className="font-serif text-3xl font-bold text-ink">
        Something went wrong
      </h1>
      <p className="max-w-md text-sm text-ink/70">
        An unexpected error occurred. Please try reloading the page.
      </p>
      <div className="mt-2 flex gap-3">
        <Button
          type="button"
          onClick={() => window.location.reload()}
          className="border border-ink bg-ink text-cream hover:bg-ink/85"
        >
          Reload
        </Button>
        <Button
          asChild
          variant="outline"
          className="border-ink bg-white text-ink hover:bg-lavender"
        >
          <Link to="/">Go home</Link>
        </Button>
      </div>
    </div>
  )
}

export default RouteErrorPage
