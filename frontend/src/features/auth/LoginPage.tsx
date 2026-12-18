import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlert } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link, useNavigate, useSearchParams } from "react-router"
import { toast } from "sonner"
import { ApiError } from "@/api/client"
import FormField from "@/components/FormField"
import { DoorIllustration } from "@/components/illustrations"
import { Input } from "@/components/ui/input"
import AuthCard from "@/features/auth/AuthCard"
import AuthSubmitButton from "@/features/auth/AuthSubmitButton"
import {
  getAuthFieldErrors,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from "@/features/auth/errors"
import { loginSchema, type LoginValues } from "@/features/auth/schemas"
import { useLogin } from "@/features/auth/useLogin"
import { safeNext } from "@/lib/safeNext"
import { useDocumentTitle } from "@/lib/useDocumentTitle"

function LoginPage() {
  useDocumentTitle("Log in - IdeaHub")
  const [searchParams] = useSearchParams()
  const nextParam = searchParams.get("next")
  const navigate = useNavigate()
  const login = useLogin()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
  })

  const onSubmit = async (values: LoginValues) => {
    setFormError(null)
    try {
      await login.mutateAsync(values)
      void navigate(safeNext(nextParam), { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setFormError("Incorrect username, email or password.")
        setValue("password", "")
      } else if (error instanceof ApiError && error.status === 429) {
        setFormError(TOO_MANY_ATTEMPTS_MESSAGE)
      } else {
        toast.error(getAuthFieldErrors(error).message)
      }
    }
  }

  const pending = login.isPending
  const joinPath = nextParam
    ? `/join?next=${encodeURIComponent(nextParam)}`
    : "/join"

  return (
    <AuthCard
      illustrationTone="lavender"
      illustration={<DoorIllustration className="w-56" />}
    >
      <h1 className="font-serif text-4xl leading-[1.05] font-bold text-ink sm:text-5xl">
        Welcome back.
      </h1>
      <p className="mt-3 text-ink/70">
        Log in to pick up where you left off.
      </p>

      <form
        className="mt-8 space-y-5"
        onSubmit={(event) => {
          void handleSubmit(onSubmit)(event)
        }}
        noValidate
      >
        <FormField
          label="Username or email"
          htmlFor="identifier"
          error={errors.identifier?.message}
        >
          <Input
            {...register("identifier")}
            className="h-11 rounded-[10px]"
            autoComplete="username"
            autoFocus
            disabled={pending}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
        >
          <Input
            {...register("password")}
            className="h-11 rounded-[10px]"
            type="password"
            autoComplete="current-password"
            disabled={pending}
          />
        </FormField>

        {formError ? (
          <p
            role="alert"
            className="flex items-center gap-1.5 text-sm font-medium text-destructive"
          >
            <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
            {formError}
          </p>
        ) : null}

        <AuthSubmitButton label="Log in" pending={pending} />
      </form>

      <p className="mt-5 text-sm text-ink/70">
        New here?{" "}
        <Link
          to={joinPath}
          className="font-medium text-brand underline underline-offset-2"
        >
          Create an account
        </Link>
      </p>
    </AuthCard>
  )
}

export default LoginPage
