import { useState, useRef, useEffect, useId } from 'react'
import { ChevronDown, Check, Search, X } from 'lucide-react'

// Tutup popover saat klik di luar atau tekan Escape.
function useDismiss(ref, active, onClose) {
  useEffect(() => {
    if (!active) return undefined
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [active, onClose, ref])
}

// Dropdown satu pilihan. options: [{ value, label }]. value '' = belum memilih (tampil label saja).
export default function Dropdown({ label, value, options, onChange, align = 'left' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const listId = useId()
  const close = () => setOpen(false)
  useDismiss(ref, open, close)

  const current = options.find(o => o.value === value)
  const active = value !== '' && value != null

  return (
    <div className="dd" ref={ref}>
      <button
        type="button"
        className={`dd-btn${active ? ' is-active' : ''}${open ? ' is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(o => !o)}
      >
        <span className="dd-label">{label}</span>
        {active && <span className="dd-value">{current?.label}</span>}
        <ChevronDown size={14} className="dd-chev" />
      </button>

      {open && (
        <ul id={listId} role="listbox" className={`dd-pop dd-align-${align}`}>
          {options.map(o => (
            <li key={o.value} role="option" aria-selected={o.value === value}>
              <button
                type="button"
                className={`dd-opt${o.value === value ? ' is-selected' : ''}`}
                onClick={() => { onChange(o.value); close() }}
              >
                <span>{o.label}</span>
                {o.value === value && <Check size={14} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Dropdown banyak pilihan dengan kotak pencarian. options: daftar string. values: array string terpilih.
export function MultiSelect({ label, options, values, onChange, searchPlaceholder = 'Cari...', align = 'left' }) {
  const [open, setOpen] = useState(false)
  const [term, setTerm] = useState('')
  const ref = useRef(null)
  const listId = useId()
  const close = () => { setOpen(false); setTerm('') }
  useDismiss(ref, open, close)

  const lower = values.map(v => v.toLowerCase())
  const isOn = (o) => lower.includes(o.toLowerCase())
  const shown = term.trim()
    ? options.filter(o => o.toLowerCase().includes(term.trim().toLowerCase()))
    : options

  const toggle = (o) => {
    onChange(isOn(o) ? values.filter(v => v.toLowerCase() !== o.toLowerCase()) : [...values, o])
  }

  return (
    <div className="dd" ref={ref}>
      <button
        type="button"
        className={`dd-btn${values.length ? ' is-active' : ''}${open ? ' is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(o => !o)}
      >
        <span className="dd-label">{label}</span>
        {values.length > 0 && <span className="dd-count">{values.length}</span>}
        <ChevronDown size={14} className="dd-chev" />
      </button>

      {open && (
        <div id={listId} className={`dd-pop dd-pop-wide dd-align-${align}`}>
          <div className="dd-search">
            <Search size={14} />
            <input
              type="text"
              value={term}
              onChange={e => setTerm(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              autoFocus
            />
            {term && (
              <button type="button" onClick={() => setTerm('')} aria-label="Hapus pencarian"><X size={13} /></button>
            )}
          </div>

          <div className="dd-grid" role="listbox" aria-multiselectable="true">
            {shown.length === 0 && <div className="dd-empty">Tidak ada yang cocok</div>}
            {shown.map(o => (
              <button
                type="button"
                key={o}
                role="option"
                aria-selected={isOn(o)}
                className={`dd-check${isOn(o) ? ' is-on' : ''}`}
                onClick={() => toggle(o)}
              >
                <span className="dd-box">{isOn(o) && <Check size={11} strokeWidth={3} />}</span>
                <span className="dd-check-text">{o}</span>
              </button>
            ))}
          </div>

          <div className="dd-foot">
            <span>{values.length ? `${values.length} dipilih` : 'Pilih satu atau lebih'}</span>
            <button type="button" disabled={!values.length} onClick={() => onChange([])}>Hapus pilihan</button>
          </div>
        </div>
      )}
    </div>
  )
}
