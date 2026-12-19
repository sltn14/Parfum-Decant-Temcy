// Ikon milik situs. BottleIcon digambar sendiri: botol decant dengan garis ukur 1/3/5/10 ml
// (motif identitas, lihat DESIGN.md). Sisanya memakai lucide dengan nama yang menjelaskan fungsinya.
export { Search as SearchGlyph, Mail as MailGlyph, X as CloseGlyph, MessageCircle as ChatGlyph, ShoppingCart as CartGlyph } from 'lucide-react'

export function BottleIcon({ size = '1em', style, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={style} {...rest}>
      <rect x="9" y="2.5" width="6" height="3.5" rx="0.8" />
      <path d="M10.5 6v2.2M13.5 6v2.2" />
      <rect x="6.5" y="8.2" width="11" height="13.3" rx="2" />
      <path d="M17.5 12.5h-2.6M17.5 15.2h-1.6M17.5 17.9h-2.6" />
    </svg>
  )
}

export function StarIcon({ size = '1em', style, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"
      style={{ color: 'var(--accent-red-text)', ...style }} {...rest}>
      <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8z" />
    </svg>
  )
}
