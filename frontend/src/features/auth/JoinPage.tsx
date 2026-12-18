import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, type Path } from "react-hook-form"
import { Link, useNavigate, useSearchParams } from "react-router"
import { toast } from "sonner"
import FormField from "@/components/FormField"
import { PlusCardIllustration } from "@/components/illustrations"
import { Input } from "@/components/ui/input"
import { ApiError } from "@/api/client"
import AuthCard from "@/features/auth/AuthCard"
import AuthSubmitButton from "@/features/auth/AuthSubmitButton"
import {
  getAuthFieldErrors,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from "@/features/auth/errors"
import { registerSchema, type RegisterValues } from "@/features/auth/schemas"
import { useRegister } from "@/features/auth/useRegister"
import { applyOrderedFieldErrors } from "@/lib/formErrors"
import { useDocumentTitle } from "@/lib/useDocumentTitle"

const FIELD_ORDER: readonly Path<RegisterValues>[] = [
  "username",
  "email",
  "password",
  "fullName",
]

function JoinPage() {
  useDocumentTitle("Join IdeaHub - IdeaHub")

  const [searchParams] = useSearchParams()
  const nextParam = searchParams.get("next")
  const navigate = useNavigate()
  const registerMutation = useRegister()

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
  })

  const loginPath = nextParam
    ? `/login?next=${encodeURIComponent(nextParam)}`
    : "/login"

  const onSubmit = async (values: RegisterValues) => {
    try {
      await registerMutation.mutateAsync(values)
      toast.success("Account created. You can log in now.")
      void navigate(loginPath)
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        toast.error(TOO_MANY_ATTEMPTS_MESSAGE)
        return
      }
      const { fieldErrors, message } = getAuthFieldErrors(error)
      const ordered = applyOrderedFieldErrors(
        fieldErrors,
        FIELD_ORDER,
        setError,
      )
      const firstField = ordered[0]?.field
      if (firstField) {
        setFocus(firstField)
      } else {
        toast.error(message)
      }
    }
  }

  const pending = registerMutation.isPending

  return (
    <AuthCard
      flip
      illustrationTone="lime"
      illustration={<PlusCardIllustration className="w-56" />}
    >
      <h1 className="font-serif text-4xl leading-[1.05] font-bold text-ink sm:text-5xl">
        Join IdeaHub
      </h1>
      <p className="mt-3 text-ink/70">
        Share proposals, vote, and join the discussion.
      </p>

      <form
        className="mt-8 space-y-5"
        onSubmit={(event) => {
          void handleSubmit(onSubmit)(event)
        }}
        noValidate
      >
        <FormField
          label="Username"
          htmlFor="username"
          error={errors.username?.message}
        >
          <Input
            {...register("username")}
            className="h-11 rounded-[10px]"
            autoComplete="username"
            autoFocus
            disabled={pending}
          />
        </FormField>

        <FormField
          label="Email address"
          htmlFor="email"
          error={errors.email?.message}
        >
          <Input
            {...register("email")}
            className="h-11 rounded-[10px]"
            type="email"
            autoComplete="email"
            disabled={pending}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="password"
          hint="At least 8 characters."
          error={errors.password?.message}
        >
          <Input
            {...register("password")}
            className="h-11 rounded-[10px]"
            type="password"
            autoComplete="new-password"
            disabled={pending}
          />
        </FormField>

        <AuthSubmitButton label="Create account" pending={pending} />
      </form>

      <p className="mt-5 text-sm text-ink/70">
        Already have an account?{" "}
        <Link
          to={loginPath}
          className="font-medium text-brand underline underline-offset-2"
        >
          Log in
        </Link>
      </p>
    </AuthCard>
  )
}

export default JoinPage
