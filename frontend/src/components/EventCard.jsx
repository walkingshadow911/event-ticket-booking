import CategoryBadge, { styleFor } from './CategoryBadge'
import { ClockIcon, MapPinIcon, SeatIcon } from './icons'
import { bookingBlockReason, dateParts, formatPrice } from '../lib/rules'

function SeatsLeft({ seats }) {
  if (seats <= 0) return <span className="font-semibold text-rose-600">Sold out</span>
  if (seats <= 10) return <span className="font-semibold text-amber-600">Only {seats} left</span>
  return <span className="text-slate-500">{seats.toLocaleString('en-IN')} seats left</span>
}

/** Event shown as a ticket: a coloured date stub, a perforation, then details. */
export default function EventCard({ event, onBook }) {
  const { day, month, weekday, time } = dateParts(event.starts_at)
  const blockedBecause = bookingBlockReason(event)

  return (
    <article className="group flex overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div
        className={`relative flex w-20 shrink-0 flex-col items-center justify-center bg-gradient-to-b ${styleFor(event.category).stub} text-white sm:w-24`}
      >
        <span className="text-xs font-semibold tracking-widest opacity-90">{month}</span>
        <span className="text-3xl font-extrabold leading-none sm:text-4xl">{day}</span>
        <span className="mt-1 text-xs font-medium opacity-90">{weekday}</span>
        {/* perforation notches */}
        <span className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-stone-50" />
        <span className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full bg-stone-50" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col border-l-2 border-dashed border-slate-200 p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <CategoryBadge category={event.category} />
          <span className="truncate font-mono text-[11px] text-slate-400">{event.code}</span>
        </div>
        <h3 className="text-base font-bold leading-snug text-slate-900 sm:text-lg">{event.name}</h3>
        <div className="mt-2 space-y-1 text-sm text-slate-500">
          <p className="flex items-center gap-1.5">
            <MapPinIcon className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <ClockIcon className="h-4 w-4 shrink-0 text-slate-400" />
            {time}
          </p>
        </div>
        {event.description && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{event.description}</p>}

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-lg font-extrabold text-slate-900">{formatPrice(event.price)}</p>
            <p className="flex items-center gap-1 text-xs">
              <SeatIcon className="h-3.5 w-3.5 text-slate-400" />
              <SeatsLeft seats={event.seats_available} />
            </p>
          </div>
          <button
            type="button"
            className={blockedBecause ? 'btn bg-slate-100 text-slate-500 disabled:opacity-100' : 'btn-primary px-5'}
            disabled={Boolean(blockedBecause)}
            onClick={() => onBook(event)}
            title={blockedBecause ?? `Book tickets for ${event.name}`}
          >
            {blockedBecause ?? 'Book'}
          </button>
        </div>
      </div>
    </article>
  )
}
