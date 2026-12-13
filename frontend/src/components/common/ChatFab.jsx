import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

// Halaman yang tidak perlu tombol ini: konsultasi itu sendiri, serta alur belanja dan bayar
// (tombol utama di sana tidak boleh tertutup atau terganggu).
const HIDDEN_ON = ['/chatbot', '/cart', '/checkout', '/success']

const SEEN_KEY = 'mincy_fab_seen'

// Tombol konsultasi mengambang di halaman customer. Cincin sorot hanya muncul sampai
// tombol diklik pertama kali, setelah itu tampil tenang.
export default function ChatFab() {
  const { pathname } = useLocation()
  const [ready, setReady] = useState(false)
  const [seen, setSeen] = useState(() => {
    try { return localStorage.getItem(SEEN_KEY) === '1' } catch { return true }
  })

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 1200)
    return () => clearTimeout(t)
  }, [])

  if (HIDDEN_ON.some(p => pathname === p || pathname.startsWith(`${p}/`))) return null

  const markSeen = () => {
    try { localStorage.setItem(SEEN_KEY, '1') } catch { /* penyimpanan tidak tersedia */ }
    setSeen(true)
  }

  return (
    <Link
      to="/chatbot"
      className={`chat-fab${ready ? ' is-in' : ''}${seen ? '' : ' is-new'}`}
      onClick={markSeen}
      aria-label="Tanya Mincy, konsultan parfum"
    >
      <span className="chat-fab-mark" aria-hidden="true">M</span>
      <span className="chat-fab-text">Tanya Mincy</span>
    </Link>
  )
}
