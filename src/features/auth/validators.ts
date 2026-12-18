export const EMAIL_MAX_LENGTH = 255
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 72

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface LoginValues {
  email: string
  password: string
}

export interface RegisterValues extends LoginValues {
  confirmPassword: string
}

export type FieldErrors<T> = Record<keyof T, string>

export function validateEmail(value: string): string {
  if (value.trim() === '') return 'Email is required.'
  if (value.length > EMAIL_MAX_LENGTH) {
    return `Email must be at most ${EMAIL_MAX_LENGTH} characters.`
  }
  if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email address.'
  return ''
}

export function validatePassword(value: string): string {
  if (value === '') return 'Password is required.'
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`
  }
  return ''
}

export function validateLogin(values: LoginValues): FieldErrors<LoginValues> {
  return {
    email: validateEmail(values.email),
    password: validatePassword(values.password),
  }
}

export function validateRegistration(values: RegisterValues): FieldErrors<RegisterValues> {
  let confirmPassword = ''
  if (values.confirmPassword === '') {
    confirmPassword = 'Please confirm your password.'
  } else if (values.confirmPassword !== values.password) {
    confirmPassword = 'Passwords do not match.'
  }
  return { ...validateLogin(values), confirmPassword }
}
