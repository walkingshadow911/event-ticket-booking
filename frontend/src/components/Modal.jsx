import { useEffect, useRef } from 'react'
import { XIcon } from './icons'

/** Accessible modal: Escape / backdrop click closes, focus moves inside. */
export default function Modal({ title, onClose, children, size = 'max-w-lg' }) {
  const panel = useRef(null)
  // Keep the latest onClose without re-running the mount effect (which would
  // steal focus back to the first field on every parent re-render).
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && closeRef.current()
    document.addEventListener('keydown', onKey)
    panel.current?.querySelector('input, select, textarea, button:not([data-close])')?.focus()
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [])

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[92vh] w-full ${size} overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button data-close type="button" onClick={onClose} className="btn-ghost -mr-2 -mt-1 p-2" aria-label="Close">
            <XIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
