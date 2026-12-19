import { Component } from 'react'

// Menangkap error saat render di satu halaman supaya tidak menjadi layar kosong total.
// resetKey (mis. path) membuat boundary pulih sendiri saat pengguna pindah halaman.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  componentDidCatch(error, info) {
    console.error('Halaman gagal ditampilkan:', error, info?.componentStack)
  }

  componentDidUpdate(prev) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    const btn = {
      minHeight: 44, padding: '0 20px', borderRadius: 'var(--radius-sm)', fontWeight: 800,
      fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'none',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
    }
    return (
      <div role="alert" style={{
        minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', textAlign: 'center', padding: '48px 24px', gap: 12
      }}>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Halaman ini bermasalah</h1>
        <p style={{ color: 'var(--text-secondary)', maxWidth: 420, lineHeight: 1.6 }}>
          Terjadi kesalahan saat menampilkan halaman. Data kamu aman. Muat ulang halaman, atau kembali ke beranda dan coba lagi.
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
          <button type="button" onClick={() => window.location.reload()}
            style={{ ...btn, background: 'var(--accent-red-solid)', color: '#fff', border: 'none' }}>
            Muat ulang halaman
          </button>
          <a href="/" style={{ ...btn, background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-default)' }}>
            Ke beranda
          </a>
        </div>
      </div>
    )
  }
}
