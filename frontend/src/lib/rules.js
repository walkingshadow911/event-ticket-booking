/**
 * Pure UI rules and formatting helpers.
 * The server enforces every business rule; these mirror them so the UI can
 * disable actions up front instead of failing after a click.
 */

const hasStarted = (startsAt, now) => new Date(startsAt) <= now

/** Why an event cannot be booked right now, or null if it can. */
export function bookingBlockReason(event, now = new Date()) {
  if (hasStarted(event.starts_at, now)) return 'Event started'
  if (event.seats_available <= 0) return 'Sold out'
  return null
}

/** A booking can be cancelled while confirmed and before its event starts. */
export function canCancel(booking, now = new Date()) {
  return booking.status === 'confirmed' && !hasStarted(booking.event.starts_at, now)
}

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
})

const wholeRupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function formatPrice(value, { whole = false } = {}) {
  if (Number(value) === 0) return 'Free'
  return (whole ? wholeRupees : rupees).format(Number(value))
}

const dateTimeFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function formatDateTime(iso) {
  return dateTimeFormat.format(new Date(iso))
}

/** Day/month parts for the ticket-stub date block. */
export function dateParts(iso) {
  const date = new Date(iso)
  return {
    day: date.getDate(),
    month: date.toLocaleString('en-IN', { month: 'short' }).toUpperCase(),
    weekday: date.toLocaleString('en-IN', { weekday: 'short' }),
    time: date.toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit' }),
  }
}

const startOfLocalDay = (yyyyMmDd) => {
  const [year, month, day] = yyyyMmDd.split('-').map(Number)
  return new Date(year, month - 1, day, 0, 0, 0, 0)
}

const endOfLocalDay = (yyyyMmDd) => {
  const [year, month, day] = yyyyMmDd.split('-').map(Number)
  return new Date(year, month - 1, day, 23, 59, 59, 999)
}

/** Build the /api/events/search query from form state, skipping blanks. */
export function buildSearchParams(filters) {
  const params = new URLSearchParams()
  for (const [key, raw] of Object.entries(filters)) {
    const value = typeof raw === 'string' ? raw.trim() : raw
    if (value === '' || value === null || value === undefined) continue
    if (key === 'date_from') params.set(key, startOfLocalDay(value).toISOString())
    else if (key === 'date_to') params.set(key, endOfLocalDay(value).toISOString())
    else params.set(key, String(value))
  }
  return params
}

const pad = (n) => String(n).padStart(2, '0')

/** ISO timestamp -> value for <input type="datetime-local"> (local time). */
export function toLocalInputValue(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** <input type="datetime-local"> value (local time) -> UTC ISO timestamp. */
export function fromLocalInputValue(value) {
  return new Date(value).toISOString()
}

/** Human message from an API error body ({detail: string | list}). */
export function errorMessage(body, fallback = 'Something went wrong') {
  const detail = body?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((item) => item.msg).join('; ')
  return fallback
}
