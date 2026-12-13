import { useMutation, useQueryClient } from "@tanstack/react-query"
import { post } from "@/api/client"
import type { UserDto } from "@/features/auth/useCurrentUser"
import { authKeys } from "@/features/auth/keys"
import type { LoginValues } from "@/features/auth/schemas"

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: LoginValues) =>
      post<UserDto>("/auth/login", values),
    onSuccess: (user) => {
      queryClient.setQueryData<UserDto | null>(authKeys.me, user)
    },
  })
}
