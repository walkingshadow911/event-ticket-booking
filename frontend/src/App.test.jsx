// @vitest-environment jsdom
/**
 * Renders the whole app against a mocked API to check routing, guards and
 * the Book / Cancel button rules on real components.
 */
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const DAY = 24 * 60 * 60 * 1000
const future = (days) => new Date(Date.now() + days * DAY).toISOString()

const EVENTS = [
  { id: 1, code: 'ROCK', name: 'Rock Night', venue: 'Arena, Pune', category: 'concert', description: '',
    starts_at: future(5), price: 500, seats_available: 40 },
  { id: 2, code: 'FULL', name: 'Full House', venue: 'Hall, Delhi', category: 'theatre', description: '',
    starts_at: future(8), price: 300, seats_available: 0 },
  { id: 3, code: 'OVER', name: 'Yesterday Gig', venue: 'Club, Goa', category: 'comedy', description: '',
    starts_at: future(-1), price: 200, seats_available: 10 },
]

const summary = (event) => ({ id: event.id, code: event.code, name: event.name, venue: event.venue,
  category: event.category, starts_at: event.starts_at })

const BOOKINGS = [
  { id: 11, event: summary(EVENTS[0]), tickets: 2, unit_price: 500, total_price: 1000, status: 'confirmed',
    booked_at: future(-2), cancelled_at: null },
  { id: 12, event: summary(EVENTS[1]), tickets: 1, unit_price: 300, total_price: 300, status: 'cancelled',
    booked_at: future(-3), cancelled_at: future(-1) },
  { id: 13, event: summary(EVENTS[2]), tickets: 1, unit_price: 200, total_price: 200, status: 'confirmed',
    booked_at: future(-4), cancelled_at: null },
]

/** An unsigned token with the claims the UI reads (the server is mocked). */
function fakeToken(role) {
  const encode = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '')
  return `${encode({ alg: 'HS256' })}.${encode({ sub: '1', role, exp: Date.now() / 1000 + 3600 })}.sig`
}

function logIn(role = 'user') {
  localStorage.setItem('ticketly.token', fakeToken(role))
  localStorage.setItem('ticketly.user', JSON.stringify({ id: 1, name: 'Priya Sharma', email: 'p@example.com', role }))
}

let routes
const json = (body, status = 200) => new Response(JSON.stringify(body), { status })

beforeEach(() => {
  routes = {
    'GET /api/events/search': () => json(EVENTS),
    'GET /api/bookings/me': () => json(BOOKINGS),
    'POST /api/events/1/book': () => json({ ...BOOKINGS[0], id: 99 }, 201),
    'POST /api/events': () => json({ detail: 'Event code ROCK already exists' }, 409),
  }
  vi.stubGlobal('fetch', vi.fn(async (url, options = {}) => {
    const key = `${options.method ?? 'GET'} ${new URL(url, 'http://localhost').pathname}`
    return routes[key] ? routes[key]() : json({ detail: `unmocked ${key}` }, 500)
  }))
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

function visit(path) {
  window.history.pushState({}, '', path)
  return render(<App />)
}

const cardFor = async (name) => (await screen.findByRole('heading', { name })).closest('article')

describe('routing and guards', () => {
  it('sends a logged-out visitor to the login page', async () => {
    visit('/')
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeTruthy()
  })

  it('keeps regular users out of the admin page', async () => {
    logIn('user')
    visit('/admin')
    expect(await screen.findByText('What are you going to next?')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull()
  })

  it('shows admins the event management table', async () => {
    logIn('admin')
    visit('/admin')
    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeTruthy()
    expect(await screen.findByText('Rock Night')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Edit Rock Night' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add seats to Rock Night' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Delete Rock Night' })).toBeTruthy()
  })
})

describe('events page', () => {
  beforeEach(() => logIn())

  it('disables Book for sold-out and started events only', async () => {
    visit('/')
    expect(within(await cardFor('Rock Night')).getByRole('button', { name: 'Book' }).disabled).toBe(false)
    expect(within(await cardFor('Full House')).getByRole('button', { name: 'Sold out' }).disabled).toBe(true)
    expect(within(await cardFor('Yesterday Gig')).getByRole('button', { name: 'Event started' }).disabled).toBe(true)
  })

  it('books the chosen number of tickets and shows a confirmation', async () => {
    const user = userEvent.setup()
    visit('/')
    await user.click(within(await cardFor('Rock Night')).getByRole('button', { name: 'Book' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'One more ticket' }))
    expect(within(dialog).getByText('₹1,000.00')).toBeTruthy()

    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }))

    expect(await screen.findByRole('status')).toBeTruthy()
    const bookCall = fetch.mock.calls.find(([url]) => url.endsWith('/api/events/1/book'))
    expect(JSON.parse(bookCall[1].body)).toEqual({ tickets: 2 })
  })
})

describe('my bookings page', () => {
  it('offers Cancel only on confirmed bookings for events that have not started', async () => {
    logIn()
    visit('/bookings')
    await screen.findByText('Booking #11', { exact: false })
    const rows = screen.getAllByRole('listitem')
    const cancelIn = (row) => within(row).queryByRole('button', { name: 'Cancel' })
    expect(cancelIn(rows[0])).not.toBeNull() // confirmed, upcoming
    expect(cancelIn(rows[1])).toBeNull() // already cancelled
    expect(cancelIn(rows[2])).toBeNull() // event has started
  })
})

describe('admin event form', () => {
  it('shows the server error for a duplicate event code', async () => {
    const user = userEvent.setup()
    logIn('admin')
    visit('/admin')
    await user.click(await screen.findByRole('button', { name: 'New event' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Event code'), 'rock')
    await user.type(within(dialog).getByLabelText('Name'), 'Another Rock Night')
    await user.type(within(dialog).getByLabelText('Venue'), 'Arena')
    await user.type(within(dialog).getByLabelText('Date & time'), '2030-01-10T19:30')
    await user.type(within(dialog).getByLabelText('Price (₹)'), '250')
    await user.type(within(dialog).getByLabelText('Seats'), '100')

    await user.click(within(dialog).getByRole('button', { name: 'Create event' }))

    await waitFor(() => expect(within(dialog).getByRole('alert').textContent).toBe('Event code ROCK already exists'))
  })
})
