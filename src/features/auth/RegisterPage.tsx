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
import {
  validateRegistration,
  type FieldErrors,
  type RegisterValues,
} from './validators'

const initialValues: RegisterValues = { email: '', password: '', confirmPassword: '' }

const emptyErrors: FieldErrors<RegisterValues> = {
  email: '',
  password: '',
  confirmPassword: '',
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState<RegisterValues>(initialValues)
  const [errors, setErrors] = useState<FieldErrors<RegisterValues>>(emptyErrors)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const name = event.target.name as keyof RegisterValues
    const next = { ...values, [name]: event.target.value }
    setValues(next)
    setErrors(validateRegistration(next))
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validateRegistration(values)
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    setSubmitting(true)
    setFormError(null)
    try {
      // The confirmation field is client-side only and is never sent.
      await register({ email: values.email, password: values.password })
      navigate(redirectTarget(location.state), { replace: true })
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : 'Unable to create your account. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className={authCardClass} aria-labelledby="register-heading">
      <h1 id="register-heading" className="font-heading text-2xl font-semibold text-neutral-900">
        Create your ClientPulse account
      </h1>
      <p className="mt-1 text-sm text-neutral-600">
        Start managing your customer relationships in one place.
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
            autoComplete="new-password"
            value={values.password}
            onChange={handleChange}
            className={`mt-1 ${inputClass}`}
            aria-invalid={errors.password !== ''}
            aria-describedby={errors.password !== '' ? 'password-error' : 'password-hint'}
          />
          {errors.password !== '' ? (
            <p id="password-error" className={fieldErrorClass}>
              {errors.password}
            </p>
          ) : (
            <p id="password-hint" className="mt-1 text-xs text-neutral-500">
              Use 8–72 characters.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="confirm-password" className={labelClass}>
            Confirm password
          </label>
          <input
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={handleChange}
            className={`mt-1 ${inputClass}`}
            aria-invalid={errors.confirmPassword !== ''}
            aria-describedby={errors.confirmPassword !== '' ? 'confirm-password-error' : undefined}
          />
          {errors.confirmPassword !== '' && (
            <p id="confirm-password-error" className={fieldErrorClass}>
              {errors.confirmPassword}
            </p>
          )}
        </div>

        <button type="submit" className={primaryButtonClass} disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-neutral-600">
        Already have an account?{' '}
        <Link to="/login" className={linkClass}>
          Sign in
        </Link>
      </p>
    </section>
  )
}
