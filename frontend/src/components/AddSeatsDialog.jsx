import { useState } from 'react'
import Modal from './Modal'
import { api } from '../api/client'

export default function AddSeatsDialog({ event, onClose, onSaved }) {
  const [seats, setSeats] = useState('50')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const count = Number(seats)
  const valid = seats !== '' && Number.isInteger(count) && count >= 1

  async function submit(e) {
    e.preventDefault()
    if (!valid) return
    setSaving(true)
    try {
      onSaved(await api.addSeats(event.id, count))
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <Modal title={`Add seats · ${event.name}`} onClose={onClose} size="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-500">
          Currently <strong className="text-slate-800">{event.seats_available}</strong> seats available.
        </p>
        <div>
          <label className="label" htmlFor="add-seats">Seats to add</label>
          <input id="add-seats" type="number" min="1" step="1" className="field" value={seats}
            onChange={(e) => setSeats(e.target.value)} />
          {!valid && <p className="mt-1 text-xs font-medium text-rose-600">Enter a whole number of at least 1</p>}
        </div>
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={!valid || saving}>
            {saving ? 'Adding…' : valid ? `Add ${count} seats` : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
