// Logo Decant Temcy: lambang + nama, sama dengan yang dipakai di navbar toko.
// Lambang di berkas logo.png punya ruang kosong di sekelilingnya, jadi dipotong dengan scale.
export default function BrandMark({ size = 40, showName = true, nameSize = '0.85rem' }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <span style={{
        width: size, height: size, overflow: 'hidden', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        <img src="/logo.png" alt={showName ? '' : 'Decant Temcy'} style={{
          width: size * 3, height: size * 3, objectFit: 'contain',
          filter: 'brightness(0) invert(1)', transform: 'scale(2.2)', transformOrigin: 'center'
        }} />
      </span>
      {showName && (
        <span style={{
          fontFamily: 'var(--font-sans)', fontWeight: 900, fontSize: nameSize,
          letterSpacing: '0.04em', textTransform: 'uppercase', lineHeight: 1.1
        }}>
          <span style={{ color: 'var(--text-primary)' }}>DECANT </span>
          <span style={{ color: 'var(--accent-red-text)' }}>TEMCY</span>
        </span>
      )}
    </span>
  )
}
