import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { post } from "@/api/client"
import { authKeys } from "@/features/auth/keys"

export function useLogout() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => post<void>("/auth/logout"),
    onSuccess: () => {
      queryClient.clear()
      queryClient.setQueryData(authKeys.me, null)
      toast.success("Signed out.")
    },
    onError: () => {
      toast.error("Could not sign out. Please try again.")
    },
  })
}
