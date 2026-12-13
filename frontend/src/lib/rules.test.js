import { describe, expect, it } from 'vitest'
import {
  bookingBlockReason,
  buildSearchParams,
  canCancel,
  errorMessage,
  formatPrice,
  fromLocalInputValue,
  toLocalInputValue,
} from './rules'

const NOW = new Date('2026-12-13T12:00:00Z')
const event = (overrides = {}) => ({ starts_at: '2026-12-20T14:00:00Z', seats_available: 10, ...overrides })

describe('bookingBlockReason', () => {
  it('allows booking a future event with seats left', () => {
    expect(bookingBlockReason(event(), NOW)).toBeNull()
  })

  it('blocks a sold-out event', () => {
    expect(bookingBlockReason(event({ seats_available: 0 }), NOW)).toBe('Sold out')
  })

  it('blocks an event that has started, even at the exact start time', () => {
    expect(bookingBlockReason(event({ starts_at: '2026-12-13T12:00:00Z' }), NOW)).toBe('Event started')
    expect(bookingBlockReason(event({ starts_at: '2026-12-01T12:00:00Z' }), NOW)).toBe('Event started')
  })

  it('reports "started" before "sold out"', () => {
    expect(bookingBlockReason(event({ starts_at: '2026-12-01T12:00:00Z', seats_available: 0 }), NOW)).toBe(
      'Event started',
    )
  })
})

describe('canCancel', () => {
  const booking = (overrides = {}) => ({ status: 'confirmed', event: event(), ...overrides })

  it('allows a confirmed booking for an event that has not started', () => {
    expect(canCancel(booking(), NOW)).toBe(true)
  })

  it('refuses an already-cancelled booking', () => {
    expect(canCancel(booking({ status: 'cancelled' }), NOW)).toBe(false)
  })

  it('refuses once the event has started', () => {
    expect(canCancel(booking({ event: event({ starts_at: '2026-12-13T12:00:00Z' }) }), NOW)).toBe(false)
  })
})

describe('formatPrice', () => {
  it('shows zero as Free', () => {
    expect(formatPrice(0)).toBe('Free')
  })

  it('formats rupees with Indian grouping and two decimals', () => {
    expect(formatPrice(123456.5)).toBe('₹1,23,456.50')
  })

  it('can drop the paise for compact summaries', () => {
    expect(formatPrice(1200, { whole: true })).toBe('₹1,200')
    expect(formatPrice(0, { whole: true })).toBe('Free')
  })
})

describe('buildSearchParams', () => {
  it('drops empty and whitespace-only filters and trims text', () => {
    const params = buildSearchParams({ name: '  rock ', venue: '   ', category: '', min_price: '', max_price: '500' })

    expect(params.toString()).toBe('name=rock&max_price=500')
  })

  it('expands dates to the start and end of the local day', () => {
    const params = buildSearchParams({ date_from: '2026-12-20', date_to: '2026-12-21' })

    expect(params.get('date_from')).toBe(new Date(2026, 11, 20, 0, 0, 0, 0).toISOString())
    expect(params.get('date_to')).toBe(new Date(2026, 11, 21, 23, 59, 59, 999).toISOString())
  })
})

describe('datetime-local conversion', () => {
  it('round-trips an ISO timestamp through the <input type="datetime-local"> format', () => {
    const iso = '2027-01-10T14:30:00.000Z'

    const local = toLocalInputValue(iso)

    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
    expect(fromLocalInputValue(local)).toBe(iso)
  })
})

describe('errorMessage', () => {
  it('uses a string detail as is', () => {
    expect(errorMessage({ detail: 'Only 3 seats available' })).toBe('Only 3 seats available')
  })

  it('joins a list of validation errors', () => {
    expect(errorMessage({ detail: [{ msg: 'a' }, { msg: 'b' }] })).toBe('a; b')
  })

  it('falls back when the body has no detail', () => {
    expect(errorMessage(null, 'Request failed')).toBe('Request failed')
  })
})
