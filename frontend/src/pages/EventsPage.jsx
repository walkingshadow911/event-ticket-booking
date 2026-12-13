import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BookingDialog from '../components/BookingDialog'
import EventCard from '../components/EventCard'
import SearchFilters, { EMPTY_FILTERS } from '../components/SearchFilters'
import { CardSkeleton, EmptyState, ErrorBanner } from '../components/States'
import { useToast } from '../components/Toast'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api/client'
import { buildSearchParams } from '../lib/rules'

/** Headline numbers for the hero, from the unfiltered catalogue. */
function summarise(events) {
  const cityOf = (venue) => venue.split(',').pop().trim().toLowerCase()
  return {
    events: events.length,
    cities: new Set(events.map((e) => cityOf(e.venue))).size,
    categories: new Set(events.map((e) => e.category)).size,
  }
}

export default function EventsPage() {
  const { user } = useAuth()
  const notify = useToast()
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')
  const [booking, setBooking] = useState(null)
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS)
  const [overview, setOverview] = useState(null)

  const load = useCallback(async (nextFilters) => {
    setStatus('loading')
    try {
      const found = await api.searchEvents(buildSearchParams(nextFilters))
      setEvents(found)
      setActiveFilters(nextFilters)
      if (Object.values(nextFilters).every((v) => v === '')) setOverview(summarise(found))
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    load(EMPTY_FILTERS)
  }, [load])

  const reset = () => {
    setFilters(EMPTY_FILTERS)
    load(EMPTY_FILTERS)
  }

  const filtered = Object.values(activeFilters).some((v) => v !== '')

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-violet-600 to-fuchsia-500 px-6 pb-20 pt-8 text-white shadow-xl shadow-brand-600/20 sm:px-10 sm:pt-10">
        {/* decorative tickets */}
        <div aria-hidden="true" className="absolute -right-10 -top-6 h-36 w-72 rotate-12 rounded-3xl border-2 border-dashed border-white/25" />
        <div aria-hidden="true" className="absolute -right-2 top-10 hidden h-36 w-72 -rotate-6 rounded-3xl bg-white/10 sm:block" />
        <div className="relative">
          <p className="text-sm font-semibold text-white/80">Hi {user.name.split(' ')[0]} 👋</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">What are you going to next?</h1>
          <p className="mt-2 max-w-xl text-white/80">Browse upcoming events and grab your seats before they are gone.</p>
          {overview && (
            <dl className="mt-6 flex flex-wrap gap-2 text-sm">
              {[
                [overview.events, overview.events === 1 ? 'upcoming event' : 'upcoming events'],
                [overview.cities, overview.cities === 1 ? 'city' : 'cities'],
                [overview.categories, overview.categories === 1 ? 'category' : 'categories'],
              ].map(([value, label]) => (
                <div key={label} className="rounded-full bg-white/15 px-3.5 py-1.5 backdrop-blur">
                  <dt className="sr-only">{label}</dt>
                  <dd><strong className="font-extrabold">{value}</strong> {label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      <div className="-mt-20 px-2 sm:px-6">
        <SearchFilters filters={filters} onChange={setFilters} onSearch={load} onReset={reset} />
      </div>

      {status === 'error' && <ErrorBanner message={error} onRetry={() => load(activeFilters)} />}

      {status === 'loading' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
        </div>
      )}

      {status === 'ready' && (
        <>
          <p className="text-sm text-slate-500">
            {events.length} {events.length === 1 ? 'event' : 'events'}{' '}
            {filtered ? (events.length === 1 ? 'matches your search' : 'match your search') : 'coming up'}
          </p>
          {events.length === 0 ? (
            <EmptyState
              title={filtered ? 'No events match those filters' : 'No upcoming events yet'}
              hint={filtered ? 'Try widening the dates or price range.' : 'Check back soon — new events are added all the time.'}
              action={filtered && <button type="button" className="btn-secondary" onClick={reset}>Clear filters</button>}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {events.map((event) => <EventCard key={event.id} event={event} onBook={setBooking} />)}
            </div>
          )}
        </>
      )}

      {booking && (
        <BookingDialog
          event={booking}
          onClose={() => setBooking(null)}
          onBooked={(result) => {
            setBooking(null)
            notify(`Booked ${result.tickets} ${result.tickets === 1 ? 'ticket' : 'tickets'} for ${result.event.name}`)
            load(activeFilters)
          }}
        />
      )}

      <p className="pt-4 text-center text-sm text-slate-400">
        Looking for your tickets? <Link to="/bookings" className="font-semibold text-brand-600 hover:underline">My bookings</Link>
      </p>
    </div>
  )
}
