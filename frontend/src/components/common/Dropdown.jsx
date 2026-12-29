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

// Rentang angka (harga) dengan tombol terapkan. min dan max: string angka, '' = tanpa batas.
export function PriceRange({ label, min, max, onApply, note, align = 'left' }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState({ min, max })
  const [error, setError] = useState('')
  const ref = useRef(null)
  const btnRef = useRef(null)
  const id = useId()
  const close = () => setOpen(false)
  useDismiss(ref, open, close)

  const active = min !== '' || max !== ''
  const rupiah = (n) => Number(n).toLocaleString('id-ID')
  const summary = min !== '' && max !== '' ? `${rupiah(min)} - ${rupiah(max)}`
    : min !== '' ? `dari ${rupiah(min)}` : `sampai ${rupiah(max)}`

  const toggle = () => {
    if (!open) { setDraft({ min, max }); setError('') }
    setOpen(!open)
  }
  const apply = (next) => { onApply(next); close(); btnRef.current?.focus() }
  const submit = (e) => {
    e.preventDefault()
    if (draft.min !== '' && draft.max !== '' && Number(draft.min) > Number(draft.max)) {
      setError('Harga minimum tidak boleh melebihi maksimum')
      return
    }
    apply(draft)
  }
  const change = (key) => (e) => {
    setError('')
    setDraft(prev => ({ ...prev, [key]: e.target.value.replace(/\D/g, '').slice(0, 9) }))
  }

  return (
    <div className="dd" ref={ref}>
      <button ref={btnRef} type="button"
        className={`dd-btn${active ? ' is-active' : ''}${open ? ' is-open' : ''}`}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={id} onClick={toggle}>
        <span className="dd-label">{label}</span>
        {active && <span className="dd-value">{summary}</span>}
        <ChevronDown size={14} className="dd-chev" aria-hidden="true" />
      </button>

      {open && (
        <form id={id} role="dialog" aria-label={`Filter ${label.toLowerCase()}`}
          className={`dd-pop dd-price dd-align-${align}`} onSubmit={submit} noValidate>
          <div className="dd-price-row">
            <div>
              <label htmlFor={`${id}-min`}>Minimum (Rp)</label>
              <input id={`${id}-min`} type="text" inputMode="numeric" autoFocus value={draft.min}
                onChange={change('min')} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} />
            </div>
            <div>
              <label htmlFor={`${id}-max`}>Maksimum (Rp)</label>
              <input id={`${id}-max`} type="text" inputMode="numeric" value={draft.max}
                onChange={change('max')} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} />
            </div>
          </div>
          {error ? <p id={`${id}-err`} role="alert" className="dd-price-error">{error}</p>
            : note && <p className="dd-price-note">{note}</p>}
          <div className="dd-price-foot">
            <button type="button" disabled={!active && !draft.min && !draft.max}
              onClick={() => apply({ min: '', max: '' })}>Hapus</button>
            <button type="submit" className="dd-price-apply">Terapkan</button>
          </div>
        </form>
      )}
    </div>
  )
}
