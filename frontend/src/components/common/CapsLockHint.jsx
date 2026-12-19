import { useEffect, useState } from 'react'

// Penanda Caps Lock untuk semua kolom isian teks: ikon kecil di dalam kolom yang sedang fokus selama
// Caps Lock aktif (tidak menutupi elemen lain).
// Catatan teknis: browser hanya memberi tahu status Caps Lock saat ada tombol ditekan, jadi bila
// Caps Lock sudah menyala sebelum kolom difokuskan, penanda muncul setelah tombol pertama ditekan.
const TEXT_TYPES = ['text', 'password', 'email', 'search', 'tel', 'url']

function isTextField(el) {
  if (!el || el.disabled || el.readOnly) return false
  if (el.tagName === 'TEXTAREA') return true
  return el.tagName === 'INPUT' && TEXT_TYPES.includes((el.getAttribute('type') || 'text').toLowerCase())
}

export default function CapsLockHint() {
  const [caps, setCaps] = useState(false)
  const [pos, setPos] = useState(null)   // { left, top } atau null bila tak ada kolom fokus

  useEffect(() => {
    let field = null
    let raf = 0

    const place = () => {
      raf = 0
      if (!field || !document.contains(field)) { setPos(null); return }
      const r = field.getBoundingClientRect()
      const S = 20
      // Ikon di ujung kanan DALAM kolom. Bila ada tombol di kanan kolom (mis. ikon mata pada
      // password), ikon digeser ke kiri tombol itu agar tidak menumpuk.
      let right = 10
      const btn = field.parentElement?.querySelector('button')
      if (btn) {
        const b = btn.getBoundingClientRect()
        if (b.left > r.left + r.width / 2 && b.top < r.bottom && b.bottom > r.top) right = r.right - b.left + 8
      }
      const top = field.tagName === 'TEXTAREA' ? r.top + 8 : r.top + (r.height - S) / 2
      setPos({ left: r.right - right - S, top })
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(place) }

    const onKey = (e) => {
      if (typeof e.getModifierState === 'function') setCaps(e.getModifierState('CapsLock'))
    }
    const onFocusIn = (e) => { field = isTextField(e.target) ? e.target : null; schedule() }
    const onFocusOut = () => { field = null; schedule() }

    document.addEventListener('keydown', onKey, true)
    document.addEventListener('keyup', onKey, true)
    document.addEventListener('focusin', onFocusIn, true)
    document.addEventListener('focusout', onFocusOut, true)
    window.addEventListener('scroll', schedule, true)
    window.addEventListener('resize', schedule)
    if (isTextField(document.activeElement)) { field = document.activeElement; schedule() }
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('keyup', onKey, true)
      document.removeEventListener('focusin', onFocusIn, true)
      document.removeEventListener('focusout', onFocusOut, true)
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  // Wilayah status selalu ada agar pembaca layar mengumumkan perubahan; teksnya hanya untuk pembaca layar
  return (
    <div role="status" aria-live="polite" style={{ position: 'fixed', zIndex: 99990, pointerEvents: 'none', left: pos?.left ?? 0, top: pos?.top ?? 0 }}>
      {caps && pos && (
        <>
          <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>Caps Lock aktif</span>
          <span title="Caps Lock aktif" aria-hidden="true" style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', width: 20, height: 20,
            background: 'var(--accent-red-solid)', color: '#fff', borderRadius: 4, boxShadow: 'var(--shadow-sm, none)'
          }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21v-6H4.5L12 3l7.5 12H15v6z" /><path d="M9 21h6" />
            </svg>
          </span>
        </>
      )}
    </div>
  )
}
