import { CATEGORIES } from './CategoryBadge'
import { SearchIcon } from './icons'

export const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  date_from: '',
  date_to: '',
  min_price: '',
  max_price: '',
}

/** Category chips search instantly; the other fields search on submit. */
export default function SearchFilters({ filters, onChange, onSearch, onReset }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value })
  const pickCategory = (category) => {
    const next = { ...filters, category }
    onChange(next)
    onSearch(next)
  }

  return (
    <form
      className="card space-y-4 p-4 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault()
        onSearch(filters)
      }}
    >
      <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
        {['', ...CATEGORIES].map((category) => (
          <button
            key={category || 'all'}
            type="button"
            onClick={() => pickCategory(category)}
            aria-pressed={filters.category === category}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold capitalize transition ${
              filters.category === category
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {category || 'All'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label className="label" htmlFor="f-name">Event name</label>
          <input id="f-name" className="field" placeholder="e.g. Jazz" value={filters.name} onChange={set('name')} />
        </div>
        <div className="lg:col-span-2">
          <label className="label" htmlFor="f-venue">Venue or city</label>
          <input id="f-venue" className="field" placeholder="e.g. Pune" value={filters.venue} onChange={set('venue')} />
        </div>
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
          <input id="f-min" type="number" min="0" step="any" className="field" value={filters.min_price}
            onChange={set('min_price')} />
        </div>
        <div>
          <label className="label" htmlFor="f-max">Max price (₹)</label>
          <input id="f-max" type="number" min="0" step="any" className="field" value={filters.max_price}
            onChange={set('max_price')} />
        </div>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4 lg:justify-end">
          <button type="button" className="btn-ghost" onClick={onReset}>
            Reset
          </button>
          <button type="submit" className="btn-primary px-6">
            <SearchIcon /> Search
          </button>
        </div>
      </div>
    </form>
  )
}
