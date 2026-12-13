import { useState } from 'react'
import Modal from './Modal'
import { CATEGORIES } from './CategoryBadge'
import { api } from '../api/client'
import { fromLocalInputValue, toLocalInputValue } from '../lib/rules'

const blank = {
  code: '',
  name: '',
  venue: '',
  category: 'concert',
  starts_at: '',
  price: '',
  seats_available: '',
  description: '',
}

function toForm(event) {
  if (!event) return blank
  return { ...event, starts_at: toLocalInputValue(event.starts_at), price: String(event.price),
    seats_available: String(event.seats_available) }
}

/** Client-side checks; the server re-validates everything. */
function validate(form) {
  const errors = {}
  for (const key of ['code', 'name', 'venue', 'starts_at']) if (!form[key].trim()) errors[key] = 'Required'
  const price = Number(form.price)
  if (form.price === '' || Number.isNaN(price) || price < 0) errors.price = 'Enter a price of 0 or more'
  else if (!/^\d+(\.\d{1,2})?$/.test(form.price.trim())) errors.price = 'At most two decimal places'
  const seats = Number(form.seats_available)
  if (form.seats_available === '' || !Number.isInteger(seats) || seats < 0) {
    errors.seats_available = 'Enter a whole number of 0 or more'
  }
  return errors
}

/** Create a new event, or edit an existing one when `event` is given. */
export default function EventFormDialog({ event, onClose, onSaved }) {
  const editing = Boolean(event)
  const [form, setForm] = useState(() => toForm(event))
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return

    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      description: form.description.trim(),
      starts_at: fromLocalInputValue(form.starts_at),
      price: Number(form.price),
      seats_available: Number(form.seats_available),
    }
    setSaving(true)
    setServerError('')
    try {
      const saved = editing ? await api.updateEvent(event.id, payload) : await api.createEvent(payload)
      onSaved(saved)
    } catch (err) {
      setServerError(err.message)
      setSaving(false)
    }
  }

  const renderField = ({ id, label, children, className = "" }) => (
    <div className={className}>
      <label className="label" htmlFor={id}>{label}</label>
      {children}
      {errors[id] && <p className="mt-1 text-xs font-medium text-rose-600">{errors[id]}</p>}
    </div>
  )

  return (
    <Modal title={editing ? `Edit ${event.name}` : 'New event'} onClose={onClose} size="max-w-2xl">
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {renderField({ id: 'code', label: 'Event code', children: (
          <input id="code" className="field font-mono uppercase" value={form.code} onChange={set('code')}
            placeholder="ROCK-2026" maxLength={32} />
        ) })}
        {renderField({ id: 'category', label: 'Category', children: (
          <select id="category" className="field capitalize" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        ) })}
        {renderField({ id: 'name', label: 'Name', className: 'sm:col-span-2', children: (
          <input id="name" className="field" value={form.name} onChange={set('name')} maxLength={200} />
        ) })}
        {renderField({ id: 'venue', label: 'Venue', className: 'sm:col-span-2', children: (
          <input id="venue" className="field" value={form.venue} onChange={set('venue')} maxLength={200} />
        ) })}
        {renderField({ id: 'starts_at', label: 'Date & time', children: (
          <input id="starts_at" type="datetime-local" className="field" value={form.starts_at}
            onChange={set('starts_at')} />
        ) })}
        <div className="grid grid-cols-2 gap-4">
          {renderField({ id: 'price', label: 'Price (₹)', children: (
            <input id="price" type="number" min="0" step="0.01" className="field" value={form.price}
              onChange={set('price')} />
          ) })}
          {renderField({ id: 'seats_available', label: 'Seats', children: (
            <input id="seats_available" type="number" min="0" step="1" className="field"
              value={form.seats_available} onChange={set('seats_available')} />
          ) })}
        </div>
        {renderField({ id: 'description', label: 'Description (optional)', className: 'sm:col-span-2', children: (
          <textarea id="description" rows={3} className="field" value={form.description}
            onChange={set('description')} maxLength={2000} />
        ) })}

        {serverError && (
          <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 sm:col-span-2">
            {serverError}
          </p>
        )}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary px-6" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
