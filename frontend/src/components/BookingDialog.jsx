import { useState } from 'react'
import Modal from './Modal'
import { MinusIcon, PlusIcon } from './icons'
import { api } from '../api/client'
import { formatDateTime, formatPrice } from '../lib/rules'

/** Choose a ticket count (1..seats available) and confirm the booking. */
export default function BookingDialog({ event, onClose, onBooked }) {
  const max = event.seats_available
  const [tickets, setTickets] = useState(1)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= max
  const current = Number.isNaN(tickets) ? 0 : tickets
  // Functional update so rapid clicks never read a stale count.
  const step = (delta) =>
    setTickets((t) => Math.min(Math.max((Number.isNaN(t) ? 0 : t) + delta, 1), max))

  async function submit(e) {
    e.preventDefault()
    if (!valid) return
    setSubmitting(true)
    setError('')
    try {
      const booking = await api.bookTickets(event.id, tickets)
      onBooked(booking)
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="font-bold text-slate-900">{event.name}</p>
          <p className="text-sm text-slate-500">{event.venue}</p>
          <p className="text-sm text-slate-500">{formatDateTime(event.starts_at)}</p>
        </div>

        <div>
          <label htmlFor="tickets" className="label">
            Number of tickets
          </label>
          <div className="flex items-center gap-3">
            <button type="button" className="btn-secondary h-11 w-11 p-0" onClick={() => step(-1)}
              disabled={current <= 1} aria-label="One fewer ticket">
              <MinusIcon />
            </button>
            <input
              id="tickets"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              step={1}
              value={Number.isNaN(tickets) ? '' : tickets}
              onChange={(e) => setTickets(e.target.value === '' ? NaN : Number(e.target.value))}
              className="field h-11 w-24 text-center text-base font-bold"
            />
            <button type="button" className="btn-secondary h-11 w-11 p-0" onClick={() => step(1)}
              disabled={current >= max} aria-label="One more ticket">
              <PlusIcon />
            </button>
            <span className="text-sm text-slate-500">of {max} available</span>
          </div>
          {!valid && (
            <p className="mt-2 text-sm text-rose-600">Choose a whole number between 1 and {max}.</p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {valid ? formatPrice(event.price * tickets) : '—'}
            </p>
            {valid && Number(event.price) > 0 && (
              <p className="text-xs text-slate-500">
                {tickets} × {formatPrice(event.price)}
              </p>
            )}
          </div>
          <button type="submit" className="btn-primary px-6" disabled={!valid || submitting}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
