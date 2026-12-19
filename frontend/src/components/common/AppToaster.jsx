import { useRef, useState } from 'react'
import { Toaster, ToastBar, toast } from 'react-hot-toast'

// Toast yang bisa digeser: seret ke kanan/kiri/bawah untuk menutup, lepas sebelum batas untuk kembali.
// Menggeser menahan timer (mouse hover sudah ditangani react-hot-toast).
const THRESHOLD = 70

function DraggableToast({ t }) {
  const start = useRef(null)
  const [d, setD] = useState({ x: 0, y: 0, active: false })

  const onDown = (e) => {
    if (e.target.closest('button')) return
    start.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setD({ x: 0, y: 0, active: true })
  }
  const onMove = (e) => {
    if (!start.current) return
    setD({ x: e.clientX - start.current.x, y: Math.max(0, e.clientY - start.current.y), active: true })
  }
  const onUp = () => {
    if (!start.current) return
    const far = Math.abs(d.x) > THRESHOLD || d.y > THRESHOLD
    start.current = null
    if (far) toast.dismiss(t.id)
    setD({ x: 0, y: 0, active: false })
  }

  return (
    <div
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      style={{
        transform: `translate(${d.x}px, ${d.y}px)`,
        opacity: Math.max(0.35, 1 - Math.max(Math.abs(d.x), d.y) / 220),
        transition: d.active ? 'none' : 'transform 0.2s ease, opacity 0.2s ease',
        touchAction: 'none', cursor: d.active ? 'grabbing' : 'grab', userSelect: 'none'
      }}
    >
      <ToastBar toast={t} />
    </div>
  )
}

export default function AppToaster() {
  return (
    <Toaster
      position="bottom-center"
      gutter={10}
      containerStyle={{ zIndex: 99999, bottom: 32 }}
      toastOptions={{
        duration: 3500,
        style: {
          background: 'var(--bg-modal)', color: 'var(--text-primary)',
          border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-md)', padding: '12px 16px',
          fontSize: '0.88rem', fontWeight: 600, maxWidth: 'min(92vw, 420px)'
        },
        success: { iconTheme: { primary: '#16a34a', secondary: '#ffffff' } },
        error: { iconTheme: { primary: '#F02E29', secondary: '#ffffff' } }
      }}
    >
      {(t) => <DraggableToast t={t} />}
    </Toaster>
  )
}
