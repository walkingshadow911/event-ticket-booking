import { useCallback, useEffect, useState } from 'react'
import AddSeatsDialog from '../components/AddSeatsDialog'
import CategoryBadge from '../components/CategoryBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import EventFormDialog from '../components/EventFormDialog'
import { EmptyState, ErrorBanner } from '../components/States'
import { useToast } from '../components/Toast'
import { PencilIcon, PlusIcon, SeatIcon, TrashIcon } from '../components/icons'
import { api } from '../api/client'
import { formatDateTime, formatPrice } from '../lib/rules'

// Admins manage past events too, so search from the beginning of time.
const ALL_EVENTS = new URLSearchParams({ date_from: '1970-01-01T00:00:00Z' })

export default function AdminPage() {
  const notify = useToast()
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(null) // {type: 'create'|'edit'|'seats'|'delete', event?}

  const load = useCallback(async () => {
    setError('')
    try {
      setEvents(await api.searchEvents(ALL_EVENTS))
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const close = () => setDialog(null)
  const done = (message) => {
    close()
    notify(message)
    load()
  }

  const now = new Date()
  const upcoming = events?.filter((e) => new Date(e.starts_at) > now) ?? []
  const stats = [
    ['Total events', events?.length ?? '—'],
    ['Upcoming', upcoming.length],
    ['Open seats', upcoming.reduce((sum, e) => sum + e.seats_available, 0).toLocaleString('en-IN')],
    ['Sold out', upcoming.filter((e) => e.seats_available === 0).length],
  ]

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-brand-600">Admin</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Manage events</h1>
          <p className="mt-1 text-slate-500">Create, edit and remove events, and top up seats.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setDialog({ type: 'create' })}>
          <PlusIcon /> New event
        </button>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {events?.length === 0 && (
        <EmptyState title="No events yet" hint="Create the first one to open bookings."
          action={<button type="button" className="btn-primary" onClick={() => setDialog({ type: 'create' })}><PlusIcon /> New event</button>} />
      )}

      {events?.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Event</th>
                <th className="px-5 py-3 font-semibold">When</th>
                <th className="px-5 py-3 text-right font-semibold">Price</th>
                <th className="px-5 py-3 text-right font-semibold">Seats</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => {
                const past = new Date(event.starts_at) <= now
                return (
                  <tr key={event.id} className={past ? 'bg-slate-50/60 text-slate-400' : ''}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold ${past ? 'text-slate-500' : 'text-slate-900'}`}>{event.name}</span>
                        {past && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-500">Past</span>}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono">{event.code}</span>
                        <CategoryBadge category={event.category} />
                        <span className="truncate">{event.venue}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">{formatDateTime(event.starts_at)}</td>
                    <td className="px-5 py-3.5 text-right font-semibold">{formatPrice(event.price)}</td>
                    <td className={`px-5 py-3.5 text-right font-semibold ${
                      event.seats_available === 0 ? 'text-rose-600' : event.seats_available <= 10 ? 'text-amber-600' : ''
                    }`}>
                      {event.seats_available === 0 ? 'Sold out' : event.seats_available.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <button type="button" className="btn-ghost px-2.5" title="Add seats" aria-label={`Add seats to ${event.name}`}
                          onClick={() => setDialog({ type: 'seats', event })}><SeatIcon /><PlusIcon className="-ml-1.5 h-3 w-3" /></button>
                        <button type="button" className="btn-ghost px-2.5" title="Edit" aria-label={`Edit ${event.name}`}
                          onClick={() => setDialog({ type: 'edit', event })}><PencilIcon /></button>
                        <button type="button" className="btn-ghost px-2.5 text-rose-600 hover:bg-rose-50" title="Delete"
                          aria-label={`Delete ${event.name}`} onClick={() => setDialog({ type: 'delete', event })}><TrashIcon /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.type === 'create' && (
        <EventFormDialog onClose={close} onSaved={(e) => done(`Created ${e.name}`)} />
      )}
      {dialog?.type === 'edit' && (
        <EventFormDialog event={dialog.event} onClose={close} onSaved={(e) => done(`Saved ${e.name}`)} />
      )}
      {dialog?.type === 'seats' && (
        <AddSeatsDialog event={dialog.event} onClose={close}
          onSaved={(e) => done(`${e.name} now has ${e.seats_available} seats available`)} />
      )}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.event.name}?`}
          message="The event and all of its bookings will be removed permanently."
          confirmLabel="Delete event"
          onClose={close}
          onConfirm={async () => {
            await api.deleteEvent(dialog.event.id)
            done(`Deleted ${dialog.event.name}`)
          }}
        />
      )}
    </div>
  )
}
