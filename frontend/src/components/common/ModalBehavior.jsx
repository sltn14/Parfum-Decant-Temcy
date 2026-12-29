import { useEffect } from 'react'

// Perilaku bersama untuk semua dialog (modal) di dalam #root, tanpa mengubah tiap halaman:
// 1. Posisi aman: bila isi dialog lebih tinggi dari layar, overlay bisa di-scroll dan bagian
//    atas tidak lagi terpotong (flex + align-items:center membuat bagian atas tak terjangkau).
// 2. Dialog bisa digeser dengan mouse atau pena: tahan di area kosong dialog lalu seret.
//    Kolom isian, tombol, tautan, dan label tidak memicu geser. Di layar sentuh geser dimatikan
//    agar scroll di dalam dialog tidak terganggu.
// Overlay dikenali dari gayanya: position fixed, menutup seluruh layar, z-index >= 1000.
// Elemen di luar #root (mis. popup Midtrans Snap) sengaja tidak disentuh.
const INTERACTIVE = 'input,textarea,select,button,a,label,summary,option,[role="button"],[contenteditable="true"],[data-nodrag]'
const THRESHOLD = 4        // piksel sebelum dianggap menggeser (supaya klik biasa tetap klik)
const KEEP_VISIBLE = 80    // sisa dialog yang minimal tetap terlihat saat digeser

function isOverlay(el) {
  if (!(el instanceof HTMLElement) || !el.firstElementChild) return false
  const cs = getComputedStyle(el)
  if (cs.position !== 'fixed' || cs.display !== 'flex') return false
  if (parseInt(cs.zIndex, 10) < 1000) return false
  return cs.top === '0px' && cs.left === '0px' && cs.right === '0px' && cs.bottom === '0px'
}

function enhance(overlay) {
  const panel = overlay.firstElementChild
  overlay.style.overflowY = 'auto'
  panel.style.margin = 'auto'          // aman saat tinggi dialog melebihi layar
  panel.style.flexShrink = '0'
  panel.style.cursor = 'grab'

  let start = null
  let moved = false
  let offset = { x: 0, y: 0 }

  const clamp = (x, y) => {
    // posisi dihitung dari rect saat ini tanpa offset lama, lalu dibatasi agar tidak keluar layar
    const r = panel.getBoundingClientRect()
    const baseLeft = r.left - offset.x, baseTop = r.top - offset.y
    const minX = KEEP_VISIBLE - r.width - baseLeft, maxX = window.innerWidth - KEEP_VISIBLE - baseLeft
    const minY = -baseTop, maxY = window.innerHeight - KEEP_VISIBLE - baseTop
    return { x: Math.min(Math.max(x, minX), maxX), y: Math.min(Math.max(y, minY), maxY) }
  }

  const onDown = (e) => {
    if (e.pointerType === 'touch' || e.button !== 0) return
    if (e.target.closest(INTERACTIVE)) return
    if (e.offsetX > panel.clientWidth && e.target === panel) return   // bilah scroll
    start = { px: e.clientX, py: e.clientY, ox: offset.x, oy: offset.y }
    moved = false
    e.preventDefault()                 // cegah teks ikut terblok saat menyeret
  }
  const onMove = (e) => {
    if (!start) return
    if (e.buttons === 0) { onUp(); return }   // tombol dilepas di luar panel sebelum sempat menggeser
    const dx = e.clientX - start.px, dy = e.clientY - start.py
    if (!moved && Math.hypot(dx, dy) < THRESHOLD) return
    // Pointer baru ditangkap setelah benar-benar digeser. Bila ditangkap sejak ditekan, browser mengirim
    // klik ke panel, bukan ke elemen yang diklik (mis. kotak pilih foto tidak bereaksi).
    if (!moved) panel.setPointerCapture?.(e.pointerId)
    moved = true
    panel.style.cursor = 'grabbing'
    offset = clamp(start.ox + dx, start.oy + dy)
    panel.style.translate = `${offset.x}px ${offset.y}px`
  }
  const onUp = () => {
    if (!start) return
    start = null
    panel.style.cursor = 'grab'
    if (moved) {
      // seret yang berakhir bukan klik: jangan sampai menutup dialog lewat klik pada overlay
      const swallow = (ev) => ev.stopPropagation()
      panel.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => panel.removeEventListener('click', swallow, true), 0)
    }
  }

  panel.addEventListener('pointerdown', onDown)
  panel.addEventListener('pointermove', onMove)
  panel.addEventListener('pointerup', onUp)
  panel.addEventListener('pointercancel', onUp)
}

export default function ModalBehavior() {
  useEffect(() => {
    const root = document.getElementById('root')
    if (!root) return
    const done = new WeakSet()
    const check = (el) => {
      if (done.has(el) || !isOverlay(el)) return
      done.add(el)
      enhance(el)
    }
    const scan = (node) => {
      if (!(node instanceof HTMLElement)) return
      check(node)
      node.querySelectorAll('[style*="position: fixed"], [class*="overlay"]').forEach(check)
    }
    scan(root)
    const mo = new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(scan)))
    mo.observe(root, { childList: true, subtree: true })
    return () => mo.disconnect()
  }, [])
  return null
}
