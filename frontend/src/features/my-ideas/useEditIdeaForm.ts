import { useState } from "react"
import { useNavigate } from "react-router"
import { ApiError } from "@/api/client"
import type { IdeaFormValues } from "@/features/ideas/ideaSchema"
import type { ViewerId } from "@/features/ideas/keys"
import { useUpdateIdea } from "@/features/ideas/useUpdateIdea"
import { getProblemFieldErrors } from "@/lib/formErrors"
import type { IdeaStatus } from "@/lib/status"

export function useEditIdeaForm(
  ideaId: number,
  viewerId: ViewerId,
  status: IdeaStatus | undefined,
) {
  const updateIdea = useUpdateIdea(viewerId)
  const navigate = useNavigate()
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingValues, setPendingValues] = useState<IdeaFormValues | null>(null)

  const saveIdea = async (values: IdeaFormValues): Promise<boolean> => {
    if (!status) {
      return false
    }
    try {
      await updateIdea.mutateAsync({
        ideaId,
        previousStatus: status,
        values,
      })
      void navigate("/my-ideas")
      return true
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        const { fieldErrors } = getProblemFieldErrors(
          error,
          "Could not save your idea. Please try again.",
        )
        if (Object.keys(fieldErrors).length > 0) {
          setServerErrors(fieldErrors)
        }
      }
      return false
    }
  }

  const onSubmit = async (values: IdeaFormValues) => {
    setServerErrors({})
    if (status === "APPROVED") {
      setPendingValues(values)
      setConfirmOpen(true)
      return
    }
    await saveIdea(values)
  }

  const onConfirm = async () => {
    if (!pendingValues) {
      return
    }
    const saved = await saveIdea(pendingValues)
    if (saved) {
      setConfirmOpen(false)
    }
  }

  const onConfirmOpenChange = (open: boolean) => {
    setConfirmOpen(open)
    if (!open) {
      setPendingValues(null)
    }
  }

  return {
    pending: updateIdea.isPending,
    serverErrors,
    confirmOpen,
    onConfirmOpenChange,
    onSubmit,
    onConfirm,
  }
}
