import { useState } from "react"
import ConfirmDialog from "@/components/ConfirmDialog"
import EmptyState from "@/components/EmptyState"
import ErrorState from "@/components/ErrorState"
import FormField from "@/components/FormField"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

function FormShowcase() {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [dangerOpen, setDangerOpen] = useState(false)

  return (
    <div className="space-y-8">
      <FormField
        label="Idea title"
        htmlFor="showcase-title"
        hint="Keep it short and clear."
        counter={{ current: 12, max: 120 }}
      >
        <Input id="showcase-title" defaultValue="Repair cafe" />
      </FormField>

      <FormField
        label="Description"
        htmlFor="showcase-description"
        error="Description must be at least 10 characters."
      >
        <Textarea
          id="showcase-description"
          defaultValue="Too short"
          aria-invalid="true"
        />
      </FormField>

      <FormField
        label="Category"
        htmlFor="showcase-category"
        hint="Choose the closest fit."
        counter={{ current: 121, max: 120 }}
      >
        {(helpers) => (
          <Select>
            <SelectTrigger
              id={helpers.id}
              aria-invalid={helpers["aria-invalid"]}
              aria-describedby={helpers["aria-describedby"]}
              className="w-full"
            >
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PROJECT">Project</SelectItem>
              <SelectItem value="EVENT">Event</SelectItem>
            </SelectContent>
          </Select>
        )}
      </FormField>

      <EmptyState
        title="No ideas yet"
        description="Be the first to propose something for the community."
        action={<Button type="button">Propose an idea</Button>}
      />

      <ErrorState
        message="We could not load the ideas."
        onRetry={() => undefined}
      />

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => setConfirmOpen(true)}>
          Open default dialog
        </Button>
        <Button
          type="button"
          variant="outline"
          className="border-ink bg-white text-ink hover:bg-lavender"
          onClick={() => setDangerOpen(true)}
        >
          Open danger dialog
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Publish this idea?"
        description="Approved ideas appear on the public feed."
        confirmLabel="Publish idea"
        onConfirm={() => setConfirmOpen(false)}
      />

      <ConfirmDialog
        open={dangerOpen}
        onOpenChange={setDangerOpen}
        title="Reject this idea?"
        description="The author will see the reason below."
        confirmLabel="Reject idea"
        tone="danger"
        onConfirm={() => setDangerOpen(false)}
      >
        <Textarea placeholder="Reason for rejection" aria-label="Reason for rejection" />
      </ConfirmDialog>
    </div>
  )
}

export default FormShowcase
