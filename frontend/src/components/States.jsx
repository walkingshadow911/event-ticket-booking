export function EmptyState({ title, hint, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-3 text-4xl" aria-hidden="true">🎟️</div>
      <p className="font-bold text-slate-900">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-slate-500">{hint}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
      <span>{message}</span>
      {onRetry && <button type="button" className="btn-secondary" onClick={onRetry}>Retry</button>}
    </div>
  )
}

export function CardSkeleton() {
  return (
    <div className="flex h-52 animate-pulse overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
      <div className="w-24 bg-slate-200" />
      <div className="flex-1 space-y-3 p-5">
        <div className="h-4 w-20 rounded bg-slate-200" />
        <div className="h-5 w-3/4 rounded bg-slate-200" />
        <div className="h-4 w-1/2 rounded bg-slate-100" />
      </div>
    </div>
  )
}
