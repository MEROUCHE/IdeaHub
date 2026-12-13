import { Loader2 } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  tone?: "default" | "danger"
  pending?: boolean
  confirmDisabled?: boolean
  onConfirm: () => void
  children?: ReactNode
}

function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "default",
  pending = false,
  confirmDisabled = false,
  onConfirm,
  children,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[14px] border border-ink bg-card shadow-hard ring-0">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-bold text-ink">
            {title}
          </DialogTitle>
          <DialogDescription className="text-ink/70">
            {description}
          </DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter className="gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
            className="h-10 min-h-[40px] border-ink bg-white text-ink hover:bg-lavender"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            disabled={pending || confirmDisabled}
            onClick={onConfirm}
            className={cn(
              "h-10 min-h-[40px] border border-ink",
              tone === "danger"
                ? "bg-red-600 text-white hover:bg-red-600/90"
                : "bg-ink text-cream hover:bg-ink/85",
            )}
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ConfirmDialog
