import { CircleAlert } from "lucide-react"
import { Component, type ReactNode } from "react"

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="flex min-h-svh items-center justify-center bg-cream px-4">
        <div className="w-full max-w-md rounded-[14px] border border-ink bg-card p-8 text-center shadow-hard">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-ink bg-peach text-ink">
            <CircleAlert className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold text-ink">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-ink/70">
            An unexpected error occurred. Please try reloading the page.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-11 rounded-[10px] border border-ink bg-ink px-5 text-sm font-medium text-cream hover:bg-ink/85"
            >
              Reload
            </button>
            <a
              href="/"
              className="inline-flex h-11 items-center rounded-[10px] border border-ink bg-white px-5 text-sm font-medium text-ink hover:bg-lavender"
            >
              Go home
            </a>
          </div>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
