import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CategoryBadge, { styleFor } from '../components/CategoryBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import { EmptyState, ErrorBanner } from '../components/States'
import { useToast } from '../components/Toast'
import { ClockIcon, MapPinIcon } from '../components/icons'
import { api } from '../api/client'
import { canCancel, dateParts, formatDateTime, formatPrice } from '../lib/rules'

function StatusPill({ booking }) {
  if (booking.status === 'cancelled') {
    return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">Cancelled</span>
  }
  if (new Date(booking.event.starts_at) <= new Date()) {
    return <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">Attended</span>
  }
  return <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Confirmed</span>
}

function BookingRow({ booking, onCancel }) {
  const cancelled = booking.status === 'cancelled'
  const { day, month } = dateParts(booking.event.starts_at)
  return (
    <li className={`card flex overflow-hidden ${cancelled ? 'opacity-70' : ''}`}>
      <div
        className={`flex w-16 shrink-0 flex-col items-center justify-center bg-gradient-to-b text-white sm:w-20 ${
          cancelled ? 'from-slate-400 to-slate-300' : styleFor(booking.event.category).stub
        }`}
      >
        <span className="text-[11px] font-semibold tracking-widest opacity-90">{month}</span>
        <span className="text-2xl font-extrabold leading-none sm:text-3xl">{day}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4 border-l-2 border-dashed border-slate-200 p-5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge category={booking.event.category} />
            <StatusPill booking={booking} />
          </div>
          <h3 className={`mt-2 text-lg font-bold text-slate-900 ${cancelled ? 'line-through decoration-slate-300' : ''}`}>
            {booking.event.name}
          </h3>
          <div className="mt-1 flex flex-col gap-1 text-sm text-slate-500 sm:flex-row sm:gap-4">
            <span className="flex items-center gap-1.5"><ClockIcon className="h-4 w-4 text-slate-400" />{formatDateTime(booking.event.starts_at)}</span>
            <span className="flex items-center gap-1.5"><MapPinIcon className="h-4 w-4 text-slate-400" />{booking.event.venue}</span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Booking #{booking.id} · booked {formatDateTime(booking.booked_at)}
            {booking.cancelled_at && ` · cancelled ${formatDateTime(booking.cancelled_at)}`}
          </p>
        </div>
        <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-4 sm:border-0 sm:pt-0 sm:text-right">
          <div>
            <p className="text-xl font-extrabold text-slate-900">{formatPrice(booking.total_price)}</p>
            <p className="text-sm text-slate-500">
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} × {formatPrice(booking.unit_price)}
            </p>
          </div>
          {canCancel(booking) && (
            <button type="button" className="btn-secondary text-rose-600 hover:bg-rose-50" onClick={() => onCancel(booking)}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

export default function MyBookingsPage() {
  const notify = useToast()
  const [bookings, setBookings] = useState(null)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(null)

  const load = useCallback(async () => {
    setError('')
    try {
      setBookings(await api.myBookings())
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const active = bookings?.filter((b) => canCancel(b)) ?? []
  const spent = active.reduce((sum, b) => sum + b.total_price, 0)

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
        <p className="mt-1 text-slate-500">Your tickets, past and upcoming. You can cancel any time before an event starts.</p>
      </section>

      {bookings && bookings.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            ['Upcoming', active.length],
            ['Tickets held', active.reduce((sum, b) => sum + b.tickets, 0)],
            ['Upcoming total', spent === 0 ? '₹0' : formatPrice(spent, { whole: true })],
          ].map(([label, value]) => (
            <div key={label} className="card min-w-0 p-3 sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">{label}</p>
              <p className="mt-1 truncate text-base font-extrabold text-slate-900 sm:text-2xl">{value}</p>
            </div>
          ))}
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={load} />}
      {!bookings && !error && <p className="text-slate-500">Loading your bookings…</p>}
      {bookings?.length === 0 && (
        <EmptyState
          title="No bookings yet"
          hint="When you book tickets they will show up here."
          action={<Link to="/" className="btn-primary">Browse events</Link>}
        />
      )}
      {bookings?.length > 0 && (
        <ul className="space-y-3">
          {bookings.map((booking) => <BookingRow key={booking.id} booking={booking} onCancel={setCancelling} />)}
        </ul>
      )}

      {cancelling && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`Your ${cancelling.tickets} ${cancelling.tickets === 1 ? 'ticket' : 'tickets'} for ${cancelling.event.name} will be released. This cannot be undone.`}
          confirmLabel="Cancel booking"
          onClose={() => setCancelling(null)}
          onConfirm={async () => {
            await api.cancelBooking(cancelling.id)
            setCancelling(null)
            notify('Booking cancelled — your seats have been released')
            load()
          }}
        />
      )}
    </div>
  )
}
