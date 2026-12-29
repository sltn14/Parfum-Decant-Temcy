import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'
import { FcGoogle } from 'react-icons/fc'
import api from '../../api/axios'
import useAuthStore from '../../store/authStore'
import toast from 'react-hot-toast'
import { API_BASE } from '../../config/env'
import BrandMark from '../../components/common/BrandMark'
import LoopVideo from '../../components/common/LoopVideo'

export default function LoginPage() {
  const [searchParams] = useSearchParams()
  const { setAuth } = useAuthStore()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)

  // Pesan error dari redirect backend setelah login Google gagal (?error=...)
  useEffect(() => {
    const error = searchParams.get('error')
    if (!error) return
    const messages = {
      google: 'Login dengan Google gagal. Coba lagi.',
      google_inactive: 'Akun kamu dinonaktifkan. Hubungi admin untuk informasi lebih lanjut.',
      google_unavailable: 'Login dengan Google belum dikonfigurasi.'
    }
    toast.error(messages[error] || messages.google)
  }, [searchParams])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.post('/auth/login', form)
      const { user, token } = res.data

      setAuth(user, token, rememberMe)

      toast.success('Login berhasil!')

      // Delay sedikit biar state sempat tersimpan
      setTimeout(() => {
        if (user.role === 'admin') {
          window.location.href = '/admin'
        } else if (user.role === 'sysadmin') {
          window.location.href = '/sysadmin'
        } else {
          window.location.href = '/'
        }
      }, 200)

    } catch (err) {
      toast.error(err.response?.data?.message || 'Login gagal')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    width: '100%', padding: '14px 16px',
    background: 'var(--bg-input)',
    border: '1px solid var(--border-input)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)', fontSize: '0.88rem',
    outline: 'none', fontFamily: 'var(--font-sans)',
    fontWeight: 500, transition: 'border-color 0.2s ease'
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>
      <style>{`
        @media (max-width: 768px) {
          .login-left-panel { padding: 32px 20px !important; }
          .login-h1 { font-size: 1.5rem !important; }
          .login-form-inner { max-width: 100% !important; }
        }
      `}</style>

      {/* Left Panel */}
      <main className="login-left-panel auth-left" style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '48px 32px', position: 'relative'
      }}>
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse at 30% 50%, rgba(240,46,41,0.08) 0%, transparent 60%)'
        }} />

        <div className="login-form-inner auth-stagger" style={{ width: '100%', maxWidth: 400, position: 'relative', zIndex: 1 }}>

          {/* Logo */}
          <Link to="/" style={{ display: 'inline-flex', marginBottom: 44, textDecoration: 'none' }}>
            <BrandMark size={44} />
          </Link>

          {/* Heading */}
          <div style={{ marginBottom: 36 }}>
            <h1 className="login-h1" style={{
              fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-sans)',
              letterSpacing: '-0.02em', textTransform: 'none', marginBottom: 8
            }}>Masuk</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 400 }}>
              Belum punya akun?{' '}
              <Link to="/register" style={{
                color: 'var(--accent-red-text)', fontWeight: 700, textDecoration: 'none'
              }}>Daftar sekarang</Link>
            </p>
          </div>

          <form onSubmit={handleSubmit}>

            {/* Email */}
            <div style={{ marginBottom: 16 }}>
              <label htmlFor="login-email" style={{
                display: 'block', fontSize: '0.65rem', fontWeight: 800,
                letterSpacing: '0.01em', textTransform: 'none',
                color: 'var(--text-muted)', marginBottom: 8
              }}>Email</label>
              <input id="login-email"
                type="email" name="email"
                value={form.email} onChange={handleChange}
                placeholder="email@example.com"
                required style={inputStyle}
                onFocus={e => e.target.style.borderColor = 'var(--accent-red)'}
                onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: 20 }}>
              <label htmlFor="login-password" style={{
                display: 'block', fontSize: '0.65rem', fontWeight: 800,
                letterSpacing: '0.01em', textTransform: 'none',
                color: 'var(--text-muted)', marginBottom: 8
              }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input id="login-password"
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  value={form.password} onChange={handleChange}
                  placeholder="Masukkan password"
                  required
                  style={{ ...inputStyle, paddingRight: 48 }}
                  onFocus={e => e.target.style.borderColor = 'var(--accent-red)'}
                  onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                  style={{
                    position: 'absolute', right: 2, width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)', cursor: 'pointer',
                    background: 'none', border: 'none'
                  }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Remember Me + Lupa Password */}
            <div style={{
              display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', marginBottom: 28
            }}>
              <label style={{
                display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer'
              }}>
                <div
                  onClick={() => setRememberMe(!rememberMe)}
                  style={{
                    width: 18, height: 18, borderRadius: 4, flexShrink: 0,
                    background: rememberMe ? 'var(--accent-red-solid)' : 'var(--bg-elevated)',
                    border: `1px solid ${rememberMe ? 'var(--accent-red)' : 'var(--border-default)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', transition: 'all 0.15s ease'
                  }}>
                  {rememberMe && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5"
                        strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span style={{
                  fontSize: '0.78rem', fontWeight: 600,
                  color: 'var(--text-secondary)'
                }}>Ingat saya</span>
              </label>

              <Link to="/forgot-password" style={{
                fontSize: '0.75rem', fontWeight: 700,
                color: 'var(--accent-red-text)', textDecoration: 'none',
                letterSpacing: '0.04em'
              }}>Lupa password?</Link>
            </div>

            {/* Submit */}
            <button type="submit" disabled={loading}
              style={{
                width: '100%', padding: '15px',
                background: loading ? 'var(--border-hover)' : 'var(--accent-red-solid)',
                color: 'white', fontWeight: 800, fontSize: '0.78rem',
                letterSpacing: '0.01em', textTransform: 'none',
                borderRadius: 'var(--radius-sm)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
                boxShadow: loading ? 'none' : '0 4px 20px rgba(240,46,41,0.35)',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={e => {
                if (!loading) {
                  e.currentTarget.style.transform = 'translateY(-1px)'
                  e.currentTarget.style.boxShadow = '0 8px 28px rgba(240,46,41,0.45)'
                }
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = loading ? 'none' : '0 4px 20px rgba(240,46,41,0.35)'
              }}>
              {loading ? 'Memproses...' : <>Masuk <ArrowRight size={15} /></>}
            </button>

            {/* Divider */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 16, margin: '24px 0'
            }}>
              <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
              <span style={{
                fontSize: '0.65rem', fontWeight: 700,
                letterSpacing: '0.01em', color: 'var(--text-muted)',
                textTransform: 'none'
              }}>atau</span>
              <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
            </div>

            {/* Google */}
            <a href={`${API_BASE}/auth/google`}
              style={{
                width: '100%', padding: '14px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
                cursor: 'pointer', textDecoration: 'none',
                transition: 'all 0.2s ease',
                fontWeight: 700, fontSize: '0.78rem',
                letterSpacing: '0.01em', textTransform: 'none',
                color: 'var(--text-secondary)'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'var(--border-hover)'
                e.currentTarget.style.color = 'var(--text-primary)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border-default)'
                e.currentTarget.style.color = 'var(--text-secondary)'
              }}>
              <FcGoogle size={18} />
              Lanjutkan dengan Google
            </a>

          </form>
        </div>
      </main>

      <div className="auth-film" aria-hidden="false">
        <LoopVideo />
      </div>
    </div>
  )
}