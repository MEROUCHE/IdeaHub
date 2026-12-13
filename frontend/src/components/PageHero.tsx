import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export type PageHeroTone = "lavender" | "lime" | "ink"

interface PageHeroProps {
  title: string
  subtitle?: string
  tone?: PageHeroTone
  badge?: ReactNode
  illustration?: ReactNode
  className?: string
  titleAs?: "h1" | "h2"
}

const TONE_CLASSES: Record<PageHeroTone, string> = {
  lavender: "bg-lavender text-ink",
  lime: "bg-lime text-ink",
  ink: "bg-ink text-cream",
}

const SUBTITLE_CLASSES: Record<PageHeroTone, string> = {
  lavender: "text-ink/70",
  lime: "text-ink/70",
  ink: "text-cream/70",
}

function PageHero({
  title,
  subtitle,
  tone = "lavender",
  badge,
  illustration,
  className,
  titleAs = "h1",
}: PageHeroProps) {
  const Heading = titleAs
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-6 rounded-[14px] border border-ink px-6 py-10 shadow-hard sm:px-10",
        TONE_CLASSES[tone],
        className,
      )}
    >
      <div>
        <Heading className="font-serif text-4xl font-bold sm:text-5xl">
          {title}
        </Heading>
        {subtitle ? (
          <p className={cn("mt-3 text-base", SUBTITLE_CLASSES[tone])}>
            {subtitle}
          </p>
        ) : null}
        {badge ? <div className="mt-5">{badge}</div> : null}
      </div>
      {illustration ? (
        <div className="hidden shrink-0 min-[640px]:block">{illustration}</div>
      ) : null}
    </div>
  )
}

export default PageHero
