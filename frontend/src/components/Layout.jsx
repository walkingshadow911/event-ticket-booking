import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { CalendarIcon, LogOutIcon, ShieldIcon, TicketIcon } from './icons'

const linkClass = ({ isActive }) =>
  `flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">
        <TicketIcon className="h-4.5 w-4.5" />
      </span>
      Ticketly
    </span>
  )
}

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

export default function Layout() {
  const { user, isAdmin, logout } = useAuth()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <NavLink to="/" aria-label="Ticketly home"><Logo /></NavLink>
          <nav className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
            <NavLink to="/" end className={linkClass}><CalendarIcon /> Events</NavLink>
            <NavLink to="/bookings" className={linkClass}><TicketIcon /> My bookings</NavLink>
            {isAdmin && <NavLink to="/admin" className={linkClass}><ShieldIcon /> Admin</NavLink>}
          </nav>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true"
                className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-500 text-sm font-bold text-white">
                {initials(user.name)}
              </span>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold leading-tight text-slate-900">{user.name}</p>
                <p className="text-xs capitalize text-slate-500">{user.role === 'admin' ? 'Administrator' : 'Member'}</p>
              </div>
            </div>
            <button type="button" className="btn-ghost px-3" onClick={logout}>
              <LogOutIcon /> <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200/70 py-8 text-center text-sm text-slate-400">
        <span className="font-semibold text-slate-500">Ticketly</span> · Book concerts, conferences, sports and
        theatre in seconds
      </footer>
    </div>
  )
}
