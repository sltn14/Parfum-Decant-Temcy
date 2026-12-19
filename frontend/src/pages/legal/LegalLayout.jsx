import { useEffect } from 'react'
import { Link } from 'react-router-dom'

// Kerangka halaman hukum: judul, tanggal pembaruan, dan isi dengan lebar baris yang nyaman dibaca.
export const LEGAL_UPDATED = '19 Desember 2026'
export const CONTACT = {
  whatsapp: { label: 'WhatsApp 0851-2806-1012', href: 'https://wa.me/6285128061012' },
  instagram: { label: 'Instagram @decant.temcy', href: 'https://www.instagram.com/decant.temcy' }
}

export function ContactLinks() {
  return (
    <ul>
      <li><a href={CONTACT.whatsapp.href} target="_blank" rel="noopener noreferrer">{CONTACT.whatsapp.label}</a></li>
      <li><a href={CONTACT.instagram.href} target="_blank" rel="noopener noreferrer">{CONTACT.instagram.label}</a></li>
    </ul>
  )
}

export default function LegalLayout({ title, intro, children }) {
  useEffect(() => {
    const prev = document.title
    document.title = `${title} | Decant Temcy`
    return () => { document.title = prev }
  }, [title])

  return (
    <article className="legal">
      <nav className="legal-switch" aria-label="Dokumen">
        <Link to="/terms">Syarat &amp; Ketentuan</Link>
        <Link to="/privacy">Kebijakan Privasi</Link>
      </nav>
      <h1>{title}</h1>
      <p className="legal-meta">Terakhir diperbarui {LEGAL_UPDATED}</p>
      {intro && <p className="legal-intro">{intro}</p>}
      {children}
    </article>
  )
}
