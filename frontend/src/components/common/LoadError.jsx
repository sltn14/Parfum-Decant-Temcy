// Pesan gagal memuat data di dalam halaman (bukan sekadar toast), lengkap dengan tombol coba lagi.
export default function LoadError({ what = 'data', onRetry }) {
  return (
    <div role="alert" style={{ textAlign: 'center', padding: '72px 24px', maxWidth: 480, margin: '0 auto' }}>
      <h3 style={{ fontSize: '1.2rem', marginBottom: 10 }}>Gagal memuat {what}</h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.7, marginBottom: 22 }}>
        Koneksi ke server terputus atau server sedang sibuk. Periksa koneksi internetmu, lalu coba lagi.
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} style={{
          padding: '12px 28px', background: 'var(--accent-red-solid)', color: '#fff',
          borderRadius: 'var(--radius-sm)', fontWeight: 700, fontSize: '0.88rem', minHeight: 44
        }}>Muat ulang</button>
      )}
    </div>
  )
}
