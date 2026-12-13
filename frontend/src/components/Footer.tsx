import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router"
import { BoxesIllustration } from "@/components/illustrations"

const YEAR = new Date().getFullYear()

function Footer() {

  return (
    <footer className="bg-ink text-cream">
      <div className="mx-auto w-full max-w-[1040px] px-4 pt-8 pb-6">
        <div className="flex items-center justify-between gap-6 rounded-[14px] border border-ink bg-lavender px-6 py-8 shadow-hard sm:px-10">
          <div>
            <p className="font-serif text-3xl font-bold text-ink sm:text-4xl">
              Ideas travel further{" "}
              <em className="text-brand italic">together.</em>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                to="/"
                className="font-mono text-sm text-ink hover:underline"
              >
                Explore the feed
              </Link>
              <Link
                to="/ideas/new"
                className="inline-flex items-center gap-1 font-mono text-sm text-ink hover:underline"
              >
                Propose an idea
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="hidden shrink-0 sm:block">
            <BoxesIllustration className="w-44" />
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="font-serif text-lg font-bold text-cream">
            IdeaHub<span className="text-lime">.</span>
          </p>
          <p className="flex items-center gap-2 font-mono text-xs text-cream">
            <span className="flex size-6 items-center justify-center rounded-md border border-cream/40 p-0.5">
              <img
                src="/logo.svg"
                alt=""
                className="size-full object-contain"
              />
            </span>
            CSCC Tech Department
          </p>
          <p className="font-mono text-xs text-cream">
            © {YEAR} IdeaHub
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
