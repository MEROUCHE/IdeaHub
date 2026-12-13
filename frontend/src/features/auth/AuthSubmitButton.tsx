import { ArrowRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AuthSubmitButtonProps {
  label: string
  pending: boolean
}

function AuthSubmitButton({ label, pending }: AuthSubmitButtonProps) {
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-11 w-full rounded-[10px] border border-ink bg-ink text-base text-cream hover:bg-ink/85"
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : null}
      {label}
      {pending ? null : (
        <ArrowRight className="size-4" aria-hidden="true" />
      )}
    </Button>
  )
}

export default AuthSubmitButton
