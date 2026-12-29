import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { X } from 'lucide-react'
import { MOBILE_APP_ENABLED, APP_PATH, isAndroid, isInstalled } from '../../config/mobileApp'

const KEY = 'app_banner_ditutup'
const HIDE_DAYS = 30
// Tidak mengganggu alur belanja dan bayar, dan tidak perlu di halaman unduhnya sendiri
const HIDDEN_ON = [APP_PATH, '/cart', '/checkout', '/success', '/chatbot']

const recentlyClosed = () => {
  try { return Date.now() - Number(localStorage.getItem(KEY) || 0) < HIDE_DAYS * 86400000 } catch { return false }
}

// Banner bawah layar di ponsel Android yang menawarkan aplikasi. Ditutup = hilang 30 hari.
export default function AppBanner() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(() => MOBILE_APP_ENABLED && isAndroid && !isInstalled() && !recentlyClosed())
  const visible = open && !HIDDEN_ON.some(p => pathname === p || pathname.startsWith(`${p}/`))

  // Android ditawari satu cara pasang saja: cegah tawaran pasang bawaan browser (PWA)
  useEffect(() => {
    if (!MOBILE_APP_ENABLED || !isAndroid) return undefined
    const stop = (e) => e.preventDefault()
    window.addEventListener('beforeinstallprompt', stop)
    return () => window.removeEventListener('beforeinstallprompt', stop)
  }, [])

  // Tombol Mincy naik selama banner tampil
  useEffect(() => {
    document.documentElement.classList.toggle('has-app-banner', visible)
    return () => document.documentElement.classList.remove('has-app-banner')
  }, [visible])

  if (!visible) return null

  const close = () => {
    try { localStorage.setItem(KEY, String(Date.now())) } catch { /* penyimpanan tidak tersedia */ }
    setOpen(false)
  }

  return (
    <aside className="app-banner" aria-label="Aplikasi Android">
      <img src="/icons/icon-192.png" alt="" width={40} height={40} />
      <p>Decant Temcy ada di Android</p>
      <Link to={APP_PATH} className="app-banner-go">Unduh aplikasi</Link>
      <button type="button" onClick={close} aria-label="Tutup banner aplikasi"><X size={18} aria-hidden="true" /></button>
    </aside>
  )
}
