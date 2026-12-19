const timestampFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatTimestamp(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return timestampFormatter.format(date)
}

export function displayOptional(value: string | null | undefined): string {
  return value !== null && value !== undefined && value.trim() !== '' ? value : '—'
}
