import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight, ArrowLeft, Check } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import BrandMark from '../../components/common/BrandMark'
import LoopVideo from '../../components/common/LoopVideo'

const AROMA_OPTIONS = [
  { value: 'Floral', label: 'Floral', desc: 'Bunga, mawar, melati' },
  { value: 'Woody', label: 'Woody', desc: 'Kayu, cedar, oud' },
  { value: 'Citrus', label: 'Citrus', desc: 'Jeruk, lemon, bergamot' },
  { value: 'Spicy', label: 'Spicy', desc: 'Rempah, lada, kayu manis' },
  { value: 'Aquatic', label: 'Aquatic', desc: 'Laut, air, segar' },
  { value: 'Fresh', label: 'Fresh', desc: 'Mint, teh, hijau' },
  { value: 'Vanilla', label: 'Vanilla', desc: 'Manis, gourmand' },
  { value: 'Musky', label: 'Musky', desc: 'Musk, amber, powdery' },
]

export default function RegisterPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    full_name: '', email: '', password: '', phone: '',
    pref_gender: '', pref_aroma: '', pref_longevity: ''
  })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async () => {
    setLoading(true)
    try {
      await api.post('/auth/register', form)
      toast.success('Registrasi berhasil! Silakan login.')
      navigate('/login')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registrasi gagal')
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

  const labelStyle = {
    display: 'block', fontSize: '0.65rem', fontWeight: 800,
    letterSpacing: '0.01em', textTransform: 'none',
    color: 'var(--text-muted)', marginBottom: 8
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      background: 'var(--bg-primary)'
    }}>
      <style>{`
        @media (max-width: 768px) {
          .register-left-panel { padding: 32px 20px !important; }
          .register-h1 { font-size: 1.5rem !important; }
        }
      `}</style>
      {/* Left - Form */}
      <main className="register-left-panel auth-left" style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '48px 32px', position: 'relative', overflowY: 'auto'
      }}>
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse at 30% 50%, rgba(240,46,41,0.06) 0%, transparent 60%)'
        }} />

        <div className="auth-stagger" style={{ width: '100%', maxWidth: 420, position: 'relative', zIndex: 1 }}>

          {/* Logo */}
          <Link to="/" style={{ display: 'inline-flex', marginBottom: 44, textDecoration: 'none' }}>
            <BrandMark size={44} />
          </Link>

          {/* Heading */}
          <div style={{ marginBottom: 32 }}>
            <h1 className="register-h1" style={{
              fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-sans)',
              letterSpacing: '-0.02em', textTransform: 'none', marginBottom: 8
            }}>
              {step === 1 ? 'Daftar' : 'Preferensi'}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 400 }}>
              {step === 1 ? (
                <>Sudah punya akun?{' '}
                  <Link to="/login" style={{ color: 'var(--accent-red-text)', fontWeight: 700 }}>Masuk</Link>
                </>
              ) : 'Ceritakan selera wangi kamu'}
            </p>
          </div>

          {/* Step indicator */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 32 }}>
            {[1, 2].map(s => (
              <div key={s} style={{
                height: 3, flex: s === 1 ? 1 : 1,
                background: s <= step ? 'var(--accent-red-solid)' : 'var(--border-default)',
                borderRadius: 2, transition: '400ms ease'
              }} />
            ))}
          </div>

          {/* Step 1 */}
          {step === 1 && (
            <div>
              <div style={{ marginBottom: 14 }}>
                <label htmlFor="reg-nama" style={labelStyle}>Nama Lengkap</label>
                <input id="reg-nama" type="text" name="full_name" value={form.full_name}
                  onChange={handleChange} placeholder="Nama lengkap kamu"
                  required style={inputStyle}
                  onFocus={e => e.target.style.borderColor = 'var(--accent-red)'}
                  onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
                />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label htmlFor="reg-email" style={labelStyle}>Email</label>
                <input id="reg-email" type="email" name="email" value={form.email}
                  onChange={handleChange} placeholder="email@example.com"
                  required style={inputStyle}
                  onFocus={e => e.target.style.borderColor = 'var(--accent-red)'}
                  onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
                />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label htmlFor="reg-hp" style={labelStyle}>
                  No. HP <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none' }}>(opsional)</span>
                </label>
                <input id="reg-hp" type="tel" name="phone" value={form.phone}
                  onChange={handleChange} placeholder="08xxxxxxxxxx"
                  style={inputStyle}
                  onFocus={e => e.target.style.borderColor = 'var(--accent-red)'}
                  onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
                />
              </div>
              <div style={{ marginBottom: 28 }}>
                <label htmlFor="reg-password" style={labelStyle}>Password</label>
                <div style={{ position: 'relative' }}>
                  <input id="reg-password"
                    type={showPass ? 'text' : 'password'}
                    name="password" value={form.password}
                    onChange={handleChange} placeholder="Minimal 8 karakter"
                    required style={{ ...inputStyle, paddingRight: 48 }}
                    onFocus={e => e.target.style.borderColor = 'var(--accent-red)'}
                    onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)}
                  aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                    style={{
                      position: 'absolute', right: 2, width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', top: '50%',
                      transform: 'translateY(-50%)', color: 'var(--text-muted)', cursor: 'pointer'
                    }}>
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button onClick={() => {
                if (!form.full_name || !form.email || !form.password) {
                  toast.error('Isi semua field yang wajib')
                  return
                }
                if (form.password.length < 8) {
                  toast.error('Password minimal 8 karakter')
                  return
                }
                setStep(2)
              }}
                style={{
                  width: '100%', padding: '15px',
                  background: 'var(--accent-red-solid)', color: 'white',
                  fontWeight: 800, fontSize: '0.78rem',
                  letterSpacing: '0.01em', textTransform: 'none',
                  borderRadius: 'var(--radius-sm)', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                  boxShadow: '0 4px 20px rgba(240,46,41,0.35)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-1px)'
                  e.currentTarget.style.boxShadow = '0 8px 28px rgba(240,46,41,0.45)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 20px rgba(240,46,41,0.35)'
                }}>
                Lanjut <ArrowRight size={15} />
              </button>
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <div>
              {/* Gender */}
              <div style={{ marginBottom: 24 }}>
                <label style={labelStyle}>Preferensi Gender Wangi</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['Male', 'Female', 'Unisex'].map(g => (
                    <button key={g} type="button"
                      onClick={() => setForm({ ...form, pref_gender: g })}
                      style={{
                        flex: 1, padding: '12px 8px',
                        background: form.pref_gender === g ? 'var(--accent-red-solid)' : 'var(--bg-elevated)',
                        border: `1px solid ${form.pref_gender === g ? 'var(--accent-red)' : 'var(--border-default)'}`,
                        borderRadius: 'var(--radius-sm)',
                        color: form.pref_gender === g ? 'white' : 'var(--text-secondary)',
                        fontWeight: 800, cursor: 'pointer',
                        fontSize: '0.68rem', letterSpacing: '0.01em', textTransform: 'none',
                        transition: 'all 0.2s ease'
                      }}>
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* Aroma */}
              <div style={{ marginBottom: 24 }}>
                <label style={labelStyle}>Aroma Favorit</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {AROMA_OPTIONS.map(({ value, label, desc }) => (
                    <button key={value} type="button"
                      onClick={() => setForm({ ...form, pref_aroma: value })}
                      style={{
                        padding: '12px 14px',
                        background: form.pref_aroma === value ? 'rgba(240,46,41,0.1)' : 'var(--bg-elevated)',
                        border: `1px solid ${form.pref_aroma === value ? 'var(--accent-red)' : 'var(--border-default)'}`,
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer', textAlign: 'left',
                        transition: 'all 0.2s ease',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                      }}>
                      <div>
                        <div style={{
                          fontSize: '0.65rem', fontWeight: 800,
                          letterSpacing: '0.01em', textTransform: 'none',
                          color: form.pref_aroma === value ? 'var(--accent-red-text)' : 'var(--text-secondary)',
                          marginBottom: 2
                        }}>{label}</div>
                        <div style={{
                          fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 400
                        }}>{desc}</div>
                      </div>
                      {form.pref_aroma === value && (
                        <Check size={14} style={{ color: 'var(--accent-red-text)', flexShrink: 0 }} />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ketahanan */}
              <div style={{ marginBottom: 32 }}>
                <label style={labelStyle}>Preferensi Ketahanan</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[
                    { value: 'pendek', label: '< 4 JAM' },
                    { value: 'sedang', label: '4-8 JAM' },
                    { value: 'lama', label: '> 8 JAM' }
                  ].map(({ value, label }) => (
                    <button key={value} type="button"
                      onClick={() => setForm({ ...form, pref_longevity: value })}
                      style={{
                        flex: 1, padding: '12px 8px',
                        background: form.pref_longevity === value ? 'var(--accent-red-solid)' : 'var(--bg-elevated)',
                        border: `1px solid ${form.pref_longevity === value ? 'var(--accent-red)' : 'var(--border-default)'}`,
                        borderRadius: 'var(--radius-sm)',
                        color: form.pref_longevity === value ? 'white' : 'var(--text-secondary)',
                        fontWeight: 800, cursor: 'pointer',
                        fontSize: '0.65rem', letterSpacing: '0.01em',
                        transition: 'all 0.2s ease'
                      }}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setStep(1)}
                  style={{
                    flex: 1, padding: '15px',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-secondary)', fontWeight: 800,
                    fontSize: '0.72rem', letterSpacing: '0.01em', textTransform: 'none',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    transition: 'all 0.2s ease'
                  }}>
                  <ArrowLeft size={14} /> Kembali
                </button>
                <button onClick={handleSubmit} disabled={loading}
                  style={{
                    flex: 2, padding: '15px',
                    background: loading ? 'var(--border-hover)' : 'var(--accent-red-solid)',
                    color: 'white', fontWeight: 800, fontSize: '0.78rem',
                    letterSpacing: '0.01em', textTransform: 'none',
                    borderRadius: 'var(--radius-sm)', border: 'none',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                    boxShadow: loading ? 'none' : '0 4px 20px rgba(240,46,41,0.35)',
                    transition: 'all 0.3s ease'
                  }}>
                  {loading ? 'Memproses...' : <>Daftar sekarang <ArrowRight size={14} /></>}
                </button>
              </div>

              <p style={{
                textAlign: 'center', marginTop: 16,
                fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 400
              }}>
                Preferensi bisa diubah kapan saja di profil kamu
              </p>
              <p style={{
                textAlign: 'center', marginTop: 8,
                fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 400, lineHeight: 1.6
              }}>
                Dengan mendaftar, kamu menyetujui{' '}
                <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-red-text)', fontWeight: 700 }}>Syarat &amp; Ketentuan</a>
                {' '}dan{' '}
                <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-red-text)', fontWeight: 700 }}>Kebijakan Privasi</a>.
              </p>
            </div>
          )}
        </div>
      </main>

      <div className="auth-film" aria-hidden="false">
        <LoopVideo followTheme />
      </div>
    </div>
  )
}