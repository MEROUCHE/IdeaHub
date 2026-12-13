import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"

function App() {
  return (
    <div className="min-h-svh bg-cream text-ink">
      <main className="mx-auto flex min-h-svh w-full max-w-[1040px] items-center px-4 py-10">
        <div className="w-full overflow-hidden rounded-[14px] border border-ink bg-lavender shadow-hard">
          <div className="bg-lime px-6 py-3 font-mono text-xs tracking-wide text-ink">
            PINNED BY THE OWNER
          </div>
          <div className="px-6 py-10 sm:px-10">
            <p className="font-mono text-xs text-ink/70">IDEAHUB</p>
            <h1 className="mt-3 font-serif text-5xl font-bold sm:text-6xl">
              Ideas travel further together.
            </h1>
            <p className="mt-4 max-w-xl text-base text-ink/80">
              The IdeaHub frontend scaffold is ready. Pages arrive in the next
              steps.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <span className="inline-flex rounded-full border border-ink bg-peach px-3 py-1 font-mono text-xs">
                PEACH
              </span>
              <Button>Placeholder action</Button>
            </div>
          </div>
        </div>
      </main>
      <Toaster />
    </div>
  )
}

export default App
