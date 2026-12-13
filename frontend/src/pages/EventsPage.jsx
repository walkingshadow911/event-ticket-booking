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

export default function EventsPage() {
  const { user } = useAuth()
  const notify = useToast()
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')
  const [booking, setBooking] = useState(null)
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS)

  const load = useCallback(async (nextFilters) => {
    setStatus('loading')
    try {
      setEvents(await api.searchEvents(buildSearchParams(nextFilters)))
      setActiveFilters(nextFilters)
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
    <div className="space-y-6">
      <section>
        <p className="text-sm font-semibold text-brand-600">Hi {user.name.split(' ')[0]} 👋</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          What are you going to next?
        </h1>
        <p className="mt-2 text-slate-500">Browse upcoming events and grab your seats before they are gone.</p>
      </section>

      <SearchFilters filters={filters} onChange={setFilters} onSearch={load} onReset={reset} />

      {status === 'error' && <ErrorBanner message={error} onRetry={() => load(activeFilters)} />}

      {status === 'loading' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
        </div>
      )}

      {status === 'ready' && (
        <>
          <p className="text-sm text-slate-500">
            {events.length} {events.length === 1 ? 'event' : 'events'} {filtered ? 'match your search' : 'coming up'}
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
