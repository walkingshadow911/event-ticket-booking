import { Logo } from '../components/Layout'

/** Split layout shared by the login and register pages. */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-600 via-violet-600 to-fuchsia-500 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="[&_span]:text-white">
          <span className="flex items-center gap-2 text-lg font-extrabold">🎟️ Ticketly</span>
        </div>
        <div className="relative z-10 max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight">Your next great night out starts here.</h2>
          <p className="mt-4 text-lg text-white/80">
            Concerts, conferences, sports and theatre — find it, pick your seats, done in seconds.
          </p>
        </div>
        <div className="relative z-10 flex gap-3">
          {['Concerts', 'Conferences', 'Sports', 'Theatre'].map((label) => (
            <span key={label} className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold backdrop-blur">
              {label}
            </span>
          ))}
        </div>
        {/* decorative tickets */}
        <div className="absolute -right-16 top-1/4 h-40 w-80 rotate-12 rounded-3xl border-2 border-dashed border-white/30" />
        <div className="absolute -right-4 top-1/3 h-40 w-80 -rotate-6 rounded-3xl bg-white/10" />
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
        </div>
      </main>
    </div>
  )
}
