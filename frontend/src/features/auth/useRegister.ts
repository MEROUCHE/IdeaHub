import { useMutation } from "@tanstack/react-query"
import { post } from "@/api/client"
import type { RegisterValues } from "@/features/auth/schemas"
import type { UserDto } from "@/features/auth/useCurrentUser"

export function useRegister() {
  return useMutation({
    mutationFn: (values: RegisterValues) =>
      post<UserDto>("/auth/register", values),
  })
}
