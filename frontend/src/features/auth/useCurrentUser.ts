import { useQuery } from "@tanstack/react-query"
import { ApiError, get } from "@/api/client"
import type { components } from "@/api/schema"
import { authKeys } from "@/features/auth/keys"

export type UserDto = components["schemas"]["UserDto"]

export type CurrentUser = Omit<UserDto, "username" | "role"> & {
  username: string
  role: NonNullable<UserDto["role"]>
}

export function useCurrentUser() {
  const query = useQuery<UserDto | null>({
    queryKey: authKeys.me,
    queryFn: async () => {
      try {
        return await get<UserDto>("/auth/me")
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null
        }
        throw error
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  })

  const data = query.data
  const user: CurrentUser | null = data
    ? {
        ...data,
        username: data.username ?? "",
        role: data.role ?? "MEMBER",
      }
    : null

  return { user, isLoading: query.isLoading, isError: query.isError }
}
