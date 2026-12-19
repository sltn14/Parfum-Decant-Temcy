import { useEffect, useRef, useState } from 'react'

// Video latar pendek yang diputar berulang tanpa suara.
// Jika pengguna memilih gerak dikurangi (atau penghemat data), hanya gambar diam yang tampil.
export default function LoopVideo({ className = '', label = 'Animasi botol parfum disemprotkan' }) {
  const ref = useRef(null)
  const [still, setStill] = useState(() => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
  })

  useEffect(() => {
    const conn = navigator.connection
    if (conn?.saveData) setStill(true)
  }, [])

  // Jeda saat tab tidak terlihat, supaya laptop tidak bekerja sia-sia
  useEffect(() => {
    const v = ref.current
    if (!v) return undefined
    const onVis = () => { if (document.hidden) v.pause(); else v.play().catch(() => {}) }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [still])

  if (still) {
    return <img className={className} src="/media/parfum-poster.jpg" alt={label} width={1280} height={720} />
  }

  return (
    <video
      ref={ref}
      className={className}
      autoPlay muted loop playsInline
      preload="metadata"
      poster="/media/parfum-poster.jpg"
      aria-label={label}
    >
      <source src="/media/parfum-loop.webm" type="video/webm" />
      <source src="/media/parfum-loop.mp4" type="video/mp4" />
    </video>
  )
}
