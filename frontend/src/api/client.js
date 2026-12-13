/** Thin fetch wrapper for the FastAPI backend. */
import { errorMessage } from '../lib/rules'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''
const TOKEN_KEY = 'ticketly.token'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function request(path, { method = 'GET', body, params } = {}) {
  const token = tokenStore.get()
  const query = params && params.toString() ? `?${params}` : ''
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${BASE_URL}${path}${query}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0)
  }

  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    // A rejected token means the session is over: let AuthProvider log out.
    if (response.status === 401 && token) window.dispatchEvent(new Event('auth:expired'))
    throw new ApiError(errorMessage(data, `Request failed (${response.status})`), response.status)
  }
  return data
}

export const api = {
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),

  listUpcomingEvents: () => request('/api/events'),
  searchEvents: (params) => request('/api/events/search', { params }),
  createEvent: (payload) => request('/api/events', { method: 'POST', body: payload }),
  updateEvent: (id, payload) => request(`/api/events/${id}`, { method: 'PUT', body: payload }),
  deleteEvent: (id) => request(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id, seats) => request(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

  bookTickets: (eventId, tickets) =>
    request(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets } }),
  myBookings: () => request('/api/bookings/me'),
  cancelBooking: (id) => request(`/api/bookings/${id}/cancel`, { method: 'POST' }),
}
