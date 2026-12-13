/** Each category gets its own colour, used on badges and ticket stubs. */
// eslint-disable-next-line react-refresh/only-export-components
export const CATEGORY_STYLES = {
  concert: { badge: 'bg-violet-50 text-violet-700 ring-violet-200', stub: 'from-violet-500 to-fuchsia-500' },
  conference: { badge: 'bg-sky-50 text-sky-700 ring-sky-200', stub: 'from-sky-500 to-cyan-500' },
  sports: { badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200', stub: 'from-emerald-500 to-teal-500' },
  theatre: { badge: 'bg-rose-50 text-rose-700 ring-rose-200', stub: 'from-rose-500 to-orange-400' },
  comedy: { badge: 'bg-amber-50 text-amber-700 ring-amber-200', stub: 'from-amber-500 to-yellow-400' },
  other: { badge: 'bg-slate-100 text-slate-700 ring-slate-200', stub: 'from-slate-500 to-slate-400' },
}

// eslint-disable-next-line react-refresh/only-export-components
export const CATEGORIES = Object.keys(CATEGORY_STYLES)

export const styleFor = (category) => CATEGORY_STYLES[category] ?? CATEGORY_STYLES.other

export default function CategoryBadge({ category }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${styleFor(category).badge}`}
    >
      {category}
    </span>
  )
}
