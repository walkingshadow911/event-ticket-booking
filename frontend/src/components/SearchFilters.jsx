import { useState } from 'react'
import { CATEGORIES } from './CategoryBadge'
import { MapPinIcon, SearchIcon, SlidersIcon } from './icons'

export const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  date_from: '',
  date_to: '',
  min_price: '',
  max_price: '',
}

const ADVANCED = ['date_from', 'date_to', 'min_price', 'max_price']

/**
 * Name/venue search bar, instant category chips, and a collapsible panel for
 * date and price ranges. Text fields search on submit.
 */
export default function SearchFilters({ filters, onChange, onSearch, onReset }) {
  const advancedCount = ADVANCED.filter((key) => filters[key] !== '').length
  const [open, setOpen] = useState(advancedCount > 0)
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value })
  const pickCategory = (category) => {
    const next = { ...filters, category }
    onChange(next)
    onSearch(next)
  }

  return (
    <form
      className="card relative z-10 space-y-4 p-4 shadow-lg shadow-slate-900/5 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault()
        onSearch(filters)
      }}
    >
      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-[3]">
          <label className="sr-only" htmlFor="f-name">Event name</label>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input id="f-name" className="field pl-10" placeholder="Search events, e.g. Jazz" value={filters.name}
            onChange={set('name')} />
        </div>
        <div className="relative flex-[2]">
          <label className="sr-only" htmlFor="f-venue">Venue or city</label>
          <MapPinIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input id="f-venue" className="field pl-10" placeholder="Venue or city" value={filters.venue}
            onChange={set('venue')} />
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary flex-1 lg:flex-none" aria-expanded={open}
            onClick={() => setOpen(!open)}>
            <SlidersIcon /> Filters
            {advancedCount > 0 && (
              <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-600 text-[11px] text-white">
                {advancedCount}
              </span>
            )}
          </button>
          <button type="submit" className="btn-primary flex-1 px-6 lg:flex-none">
            <SearchIcon /> Search
          </button>
        </div>
      </div>

      {open && (
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
          <div>
            <label className="label" htmlFor="f-from">From</label>
            <input id="f-from" type="date" className="field" value={filters.date_from} onChange={set('date_from')} />
          </div>
          <div>
            <label className="label" htmlFor="f-to">To</label>
            <input id="f-to" type="date" className="field" value={filters.date_to} onChange={set('date_to')} />
          </div>
          <div>
            <label className="label" htmlFor="f-min">Min price (₹)</label>
            <input id="f-min" type="number" min="0" step="any" className="field" placeholder="0"
              value={filters.min_price} onChange={set('min_price')} />
          </div>
          <div>
            <label className="label" htmlFor="f-max">Max price (₹)</label>
            <input id="f-max" type="number" min="0" step="any" className="field" placeholder="Any"
              value={filters.max_price} onChange={set('max_price')} />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
          {['', ...CATEGORIES].map((category) => (
            <button
              key={category || 'all'}
              type="button"
              onClick={() => pickCategory(category)}
              aria-pressed={filters.category === category}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold capitalize transition ${
                filters.category === category
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {category || 'All'}
            </button>
          ))}
        </div>
        <button type="button" className="btn-ghost px-3 text-slate-500" onClick={onReset}>
          Reset
        </button>
      </div>
    </form>
  )
}
