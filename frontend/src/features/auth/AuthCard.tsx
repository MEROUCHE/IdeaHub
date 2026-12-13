import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface AuthCardProps {
  illustration: ReactNode
  illustrationTone: "lavender" | "lime"
  flip?: boolean
  children: ReactNode
}

function AuthCard({
  illustration,
  illustrationTone,
  flip = false,
  children,
}: AuthCardProps) {
  const illustrationPane = (
    <div
      className={cn(
        "hidden w-1/2 items-center justify-center p-10 md:flex",
        illustrationTone === "lavender" ? "bg-lavender" : "bg-lime",
      )}
    >
      {illustration}
    </div>
  )
  const formPane = <div className="w-full p-6 sm:p-10 md:w-1/2">{children}</div>

  return (
    <div className="flex overflow-hidden rounded-[14px] border border-ink bg-card shadow-hard">
      {flip ? (
        <>
          {formPane}
          {illustrationPane}
        </>
      ) : (
        <>
          {illustrationPane}
          {formPane}
        </>
      )}
    </div>
  )
}

export default AuthCard
