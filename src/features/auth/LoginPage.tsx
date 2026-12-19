import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../../lib/api/errors'
import {
  authCardClass,
  fieldErrorClass,
  inputClass,
  labelClass,
  linkClass,
  primaryButtonClass,
} from './auth-ui'
import { redirectTarget } from './redirect'
import { useAuth } from './useAuth'
import { validateLogin, type FieldErrors, type LoginValues } from './validators'

const initialValues: LoginValues = { email: '', password: '' }

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState<LoginValues>(initialValues)
  const [errors, setErrors] = useState<FieldErrors<LoginValues>>({ email: '', password: '' })
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const name = event.target.name as keyof LoginValues
    const next = { ...values, [name]: event.target.value }
    setValues(next)
    setErrors(validateLogin(next))
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validateLogin(values)
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    setSubmitting(true)
    setFormError(null)
    try {
      await login({ email: values.email, password: values.password })
      navigate(redirectTarget(location.state), { replace: true })
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : 'Unable to sign in. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className={authCardClass} aria-labelledby="login-heading">
      <h1 id="login-heading" className="font-heading text-2xl font-semibold text-neutral-900">
        Sign in to ClientPulse
      </h1>
      <p className="mt-1 text-sm text-neutral-600">
        Enter your account credentials to continue.
      </p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        {formError !== null && (
          <p
            role="alert"
            className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
          >
            {formError}
          </p>
        )}

        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            className={`mt-1 ${inputClass}`}
            aria-invalid={errors.email !== ''}
            aria-describedby={errors.email !== '' ? 'email-error' : undefined}
            placeholder="you@example.com"
          />
          {errors.email !== '' && (
            <p id="email-error" className={fieldErrorClass}>
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
            className={`mt-1 ${inputClass}`}
            aria-invalid={errors.password !== ''}
            aria-describedby={errors.password !== '' ? 'password-error' : undefined}
          />
          {errors.password !== '' && (
            <p id="password-error" className={fieldErrorClass}>
              {errors.password}
            </p>
          )}
        </div>

        <button type="submit" className={primaryButtonClass} disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-neutral-600">
        New to ClientPulse?{' '}
        <Link to="/register" className={linkClass}>
          Create an account
        </Link>
      </p>
    </section>
  )
}
