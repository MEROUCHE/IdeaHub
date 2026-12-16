import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { REJECTION_REASON_MAX_LENGTH } from "@/lib/fieldLimits"

const rejectSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Enter a reason.")
    .max(
      REJECTION_REASON_MAX_LENGTH,
      `Reason must be at most ${REJECTION_REASON_MAX_LENGTH} characters.`,
    ),
})

type RejectValues = z.infer<typeof rejectSchema>

export function useRejectReasonForm() {
  const {
    register,
    handleSubmit,
    control,
    setError,
    reset,
    formState: { errors },
  } = useForm<RejectValues>({
    resolver: zodResolver(rejectSchema),
    mode: "onChange",
    defaultValues: { reason: "" },
  })

  const reason = useWatch({ control, name: "reason" }) ?? ""

  const setReasonError = (message: string) => {
    setError("reason", { type: "server", message })
  }

  const clear = () => reset({ reason: "" })

  return { register, handleSubmit, errors, reason, setReasonError, clear }
}
