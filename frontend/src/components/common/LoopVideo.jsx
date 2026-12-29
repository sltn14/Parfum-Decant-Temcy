import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import useThemeStore from '../../store/themeStore'

// Video latar pendek yang diputar berulang tanpa suara.
// Jika pengguna memilih gerak dikurangi (atau penghemat data), hanya gambar diam yang tampil.
// followTheme: di tema terang memakai versi berlatar terang supaya menyatu dengan halaman.
export default function LoopVideo({ className = '', followTheme = false, label = 'Animasi botol parfum disemprotkan' }) {
  const ref = useRef(null)
  const theme = useThemeStore(s => s.theme)
  const suffix = followTheme && theme === 'light' ? '-terang' : ''
  const [paused, setPaused] = useState(false) // dihentikan pengguna lewat tombol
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
    const onVis = () => { if (document.hidden) v.pause(); else if (!paused) v.play().catch(() => {}) }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [still, paused])

  const toggle = () => {
    const v = ref.current
    if (paused) v.play().catch(() => {}); else v.pause()
    setPaused(!paused)
  }

  if (still) {
    return <img className={className} src={`/media/parfum-poster${suffix}.jpg`} alt={label} width={1280} height={720} />
  }

  return (
    <>
    <video
      key={suffix}
      ref={ref}
      className={className}
      autoPlay={!paused} muted loop playsInline
      preload="metadata"
      poster={`/media/parfum-poster${suffix}.jpg`}
      aria-label={label}
    >
      <source src={`/media/parfum-loop${suffix}.webm`} type="video/webm" />
      <source src={`/media/parfum-loop${suffix}.mp4`} type="video/mp4" />
    </video>
    <button type="button" className="loop-toggle" onClick={toggle}
      aria-label={paused ? 'Putar animasi' : 'Hentikan animasi'}>
      {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
    </button>
    </>
  )
}
