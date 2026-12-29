import { useState, useEffect } from 'react'
import { Mail, Globe, MessageCircle, Save, Wifi, WifiOff, Eye, EyeOff } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

export default function SysAdminConfig() {
  const [configs, setConfigs] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testingSmtp, setTestingSmtp] = useState(false)
  const [testingAi, setTestingAi] = useState(false)
  const [smtpResult, setSmtpResult] = useState(null)
  const [aiResult, setAiResult] = useState(null)
  const [showPass, setShowPass] = useState({})
  const [form, setForm] = useState({})

  useEffect(() => { fetchConfigs() }, [])

  const fetchConfigs = async () => {
    try {
      const res = await api.get('/sysadmin/config')
      setConfigs(res.data.configs)
      setForm(res.data.configs)
    } catch { toast.error('Gagal memuat konfigurasi') }
    finally { setLoading(false) }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.put('/sysadmin/config', { configs: form })
      toast.success('Konfigurasi berhasil disimpan!')
      fetchConfigs()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan')
    } finally { setSaving(false) }
  }

  const handleTestSmtp = async () => {
    setTestingSmtp(true)
    setSmtpResult(null)
    try {
      const res = await api.post('/sysadmin/config/test-smtp')
      setSmtpResult({ ok: true, message: res.data.message })
      toast.success(res.data.message)
    } catch (err) {
      setSmtpResult({ ok: false, message: err.response?.data?.message || 'Koneksi SMTP gagal' })
      toast.error(err.response?.data?.message || 'Koneksi SMTP gagal')
    } finally { setTestingSmtp(false) }
  }

  const handleTestAi = async () => {
    setTestingAi(true)
    setAiResult(null)
    try {
      const res = await api.post('/sysadmin/config/test-chatbot')
      setAiResult({ ok: true, message: res.data.message })
      toast.success(res.data.message)
    } catch (err) {
      setAiResult({ ok: false, message: err.response?.data?.message || 'Layanan chatbot tidak tersedia' })
      toast.error(err.response?.data?.message || 'Layanan chatbot tidak tersedia')
    } finally { setTestingAi(false) }
  }

  const toggleShowPass = (key) => {
    setShowPass(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const inputStyle = {
    width: '100%', padding: '11px 14px',
    background: 'var(--bg-input)',
    border: '1px solid var(--border-input)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)', fontSize: '0.85rem',
    outline: 'none', fontFamily: 'var(--font-sans)',
    fontWeight: 500, transition: 'border-color 0.2s ease'
  }

  const labelStyle = {
    display: 'block', fontSize: '0.6rem', fontWeight: 800,
    letterSpacing: '0.01em', textTransform: 'none',
    color: 'var(--text-muted)', marginBottom: 6
  }

  const sectionStyle = {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-lg)', padding: 28,
    marginBottom: 20
  }

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
      <div style={{ width: 40, height: 40, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: '#F02E29', animation: 'rotate-slow 0.8s linear infinite' }} />
    </div>
  )

  return (
    <div>
      <style>{`
        .syscfg-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 32px; }
        .syscfg-h1 { font-weight: 900; font-size: 1.8rem; letter-spacing: -0.02em; text-transform: uppercase; margin: 0; }
        .syscfg-save-btn {
          display: flex; align-items: center; gap: 8px;
          padding: 11px 22px; color: white; font-weight: 800;
          font-size: 0.68rem; letter-spacing: 0.12em; text-transform: uppercase;
          border-radius: var(--radius-sm); border: none;
        }
        .syscfg-smtp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        @media (max-width: 768px) {
          .syscfg-header { flex-direction: column !important; align-items: flex-start !important; gap: 16px !important; margin-bottom: 20px !important; }
          .syscfg-h1 { font-size: 1.3rem !important; }
          .syscfg-save-btn { width: 100% !important; justify-content: center !important; }
          .syscfg-smtp-grid { grid-template-columns: 1fr !important; }
          .syscfg-section-header { flex-direction: column !important; align-items: flex-start !important; gap: 12px !important; }
          .syscfg-section-header > div:last-child { width: 100% !important; justify-content: flex-start !important; }
          .syscfg-section { padding: 18px !important; }
        }
      `}</style>

      {/* Header */}
      <div className="syscfg-header">
        <div>
          <div style={{
            fontSize: '0.62rem', fontWeight: 800,
            letterSpacing: '0.01em', textTransform: 'none',
            color: 'var(--accent-red-text)', marginBottom: 8
          }}>Administrator Sistem</div>
          <h1 className="syscfg-h1">Konfigurasi sistem</h1>
        </div>
        <button onClick={handleSave} disabled={saving} className="syscfg-save-btn"
          style={{
            background: saving ? 'var(--border-hover)' : 'var(--accent-red-solid)',
            cursor: saving ? 'not-allowed' : 'pointer',
            boxShadow: saving ? 'none' : '0 4px 14px rgba(240,46,41,0.3)'
          }}>
          <Save size={14} />
          {saving ? 'Menyimpan...' : 'Simpan semua'}
        </button>
      </div>

      {/* SMTP Config */}
      <div style={sectionStyle}>
        <div className="syscfg-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingBottom: 14, borderBottom: '1px solid var(--border-default)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', background: 'rgba(245,158,11,0.1)', color: 'var(--c-warn)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Mail size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>Email Service (SMTP)</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 400 }}>Konfigurasi layanan email untuk notifikasi</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {smtpResult && (
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: smtpResult.ok ? 'var(--c-ok)' : 'var(--c-err)', display: 'flex', alignItems: 'center', gap: 4 }}>
                {smtpResult.ok ? <Wifi size={13} /> : <WifiOff size={13} />}
                {smtpResult.ok ? 'ONLINE' : 'OFFLINE'}
              </span>
            )}
            <button onClick={handleTestSmtp} disabled={testingSmtp}
              style={{
                padding: '7px 16px',
                background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)',
                borderRadius: 'var(--radius-sm)', color: 'var(--c-warn)',
                fontWeight: 800, fontSize: '0.65rem', letterSpacing: '0.01em', textTransform: 'none',
                cursor: testingSmtp ? 'not-allowed' : 'pointer', transition: 'all 0.2s ease'
              }}>
              {testingSmtp ? 'Testing...' : 'Test koneksi'}
            </button>
          </div>
        </div>

        <div className="syscfg-smtp-grid">
          <div>
            <label style={labelStyle}>SMTP Host</label>
            <input type="text" value={form.SMTP_HOST || ''}
              onChange={e => setForm(prev => ({ ...prev, SMTP_HOST: e.target.value }))}
              placeholder="smtp.gmail.com" style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#F02E29'}
              onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
            />
          </div>
          <div>
            <label style={labelStyle}>SMTP Port</label>
            <input type="text" value={form.SMTP_PORT || ''}
              onChange={e => setForm(prev => ({ ...prev, SMTP_PORT: e.target.value }))}
              placeholder="587" style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#F02E29'}
              onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
            />
          </div>
          <div>
            <label style={labelStyle}>Email Pengirim</label>
            <input type="email" value={form.SMTP_USER || ''}
              onChange={e => setForm(prev => ({ ...prev, SMTP_USER: e.target.value }))}
              placeholder="email@domain.com" style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#F02E29'}
              onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
            />
          </div>
          <div>
            <label style={labelStyle}>App Password</label>
            <div style={{ position: 'relative' }}>
              <input type={showPass.SMTP_PASS ? 'text' : 'password'} value={form.SMTP_PASS || ''}
                onChange={e => setForm(prev => ({ ...prev, SMTP_PASS: e.target.value }))}
                placeholder="App password Gmail" style={{ ...inputStyle, paddingRight: 44 }}
                onFocus={e => e.target.style.borderColor = '#F02E29'}
                onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
              />
              <button type="button" onClick={() => toggleShowPass('SMTP_PASS')} aria-label={showPass.SMTP_PASS ? 'Sembunyikan nilai' : 'Tampilkan nilai'}
                style={{ position: 'absolute', right: 2, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', cursor: 'pointer', background: 'none', border: 'none' }}>
                {showPass.SMTP_PASS ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Google OAuth Config */}
      <div style={sectionStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, paddingBottom: 14, borderBottom: '1px solid var(--border-default)' }}>
          <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', background: 'rgba(59,130,246,0.1)', color: 'var(--c-info)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Globe size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>Google OAuth</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 400 }}>Konfigurasi autentikasi Google</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>Google Client ID</label>
            <input type="text" value={form.GOOGLE_CLIENT_ID || ''}
              onChange={e => setForm(prev => ({ ...prev, GOOGLE_CLIENT_ID: e.target.value }))}
              placeholder="xxxx.apps.googleusercontent.com" style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#F02E29'}
              onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
            />
          </div>
          <div>
            <label style={labelStyle}>Google Client Secret</label>
            <div style={{ position: 'relative' }}>
              <input type={showPass.GOOGLE_CLIENT_SECRET ? 'text' : 'password'} value={form.GOOGLE_CLIENT_SECRET || ''}
                onChange={e => setForm(prev => ({ ...prev, GOOGLE_CLIENT_SECRET: e.target.value }))}
                placeholder="GOCSPX-xxxxxxxxxxxx" style={{ ...inputStyle, paddingRight: 44 }}
                onFocus={e => e.target.style.borderColor = '#F02E29'}
                onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
              />
              <button type="button" onClick={() => toggleShowPass('GOOGLE_CLIENT_SECRET')} aria-label={showPass.GOOGLE_CLIENT_SECRET ? 'Sembunyikan nilai' : 'Tampilkan nilai'}
                style={{ position: 'absolute', right: 2, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', cursor: 'pointer', background: 'none', border: 'none' }}>
                {showPass.GOOGLE_CLIENT_SECRET ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Layanan Chatbot Mincy */}
      <div style={sectionStyle}>
        <div className="syscfg-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingBottom: 14, borderBottom: '1px solid var(--border-default)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', background: 'rgba(240,46,41,0.1)', color: 'var(--accent-red-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MessageCircle size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>Layanan Chatbot Mincy</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 400 }}>Alamat dan kunci akses layanan konsultasi parfum</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {aiResult && (
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: aiResult.ok ? 'var(--c-ok)' : 'var(--c-err)', display: 'flex', alignItems: 'center', gap: 4 }}>
                {aiResult.ok ? <Wifi size={13} /> : <WifiOff size={13} />}
                {aiResult.ok ? 'ONLINE' : 'OFFLINE'}
              </span>
            )}
            <button onClick={handleTestAi} disabled={testingAi}
              style={{
                padding: '7px 16px',
                background: 'rgba(240,46,41,0.08)', border: '1px solid rgba(240,46,41,0.25)',
                borderRadius: 'var(--radius-sm)', color: 'var(--accent-red-text)',
                fontWeight: 800, fontSize: '0.65rem', letterSpacing: '0.01em', textTransform: 'none',
                cursor: testingAi ? 'not-allowed' : 'pointer', transition: 'all 0.2s ease'
              }}>
              {testingAi ? 'Mengecek...' : 'Test koneksi'}
            </button>
          </div>
        </div>

        {aiResult && (
          <div style={{ marginBottom: 14, fontSize: '0.78rem', fontWeight: 600, color: aiResult.ok ? 'var(--c-ok)' : 'var(--c-err)' }}>
            {aiResult.message}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>Alamat layanan (URL)</label>
            <input type="text" value={form.CHATBOT_API_URL || ''}
              onChange={e => setForm(prev => ({ ...prev, CHATBOT_API_URL: e.target.value }))}
              placeholder="http://chatbot:8000" style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#F02E29'}
              onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
            />
          </div>
          <div>
            <label style={labelStyle}>API key</label>
            <div style={{ position: 'relative' }}>
              <input type={showPass.CHATBOT_API_KEY ? 'text' : 'password'} value={form.CHATBOT_API_KEY || ''}
                onChange={e => setForm(prev => ({ ...prev, CHATBOT_API_KEY: e.target.value }))}
                placeholder="Kunci akses dari tim chatbot" style={{ ...inputStyle, paddingRight: 44 }}
                onFocus={e => e.target.style.borderColor = '#F02E29'}
                onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
              />
              <button type="button" onClick={() => toggleShowPass('CHATBOT_API_KEY')} aria-label={showPass.CHATBOT_API_KEY ? 'Sembunyikan nilai' : 'Tampilkan nilai'}
                style={{ position: 'absolute', right: 2, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', cursor: 'pointer', background: 'none', border: 'none' }}>
                {showPass.CHATBOT_API_KEY ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>

        <div style={{
          marginTop: 14, padding: '12px 14px',
          background: 'rgba(240,46,41,0.06)',
          border: '1px solid rgba(240,46,41,0.15)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 400, lineHeight: 1.6
        }}>
          Mincy dijalankan oleh layanan chatbot terpisah yang menjawab dengan aturan dan klasifikasi maksud pesan, lalu web menambahkan data produk dari database. Isi alamat layanan dan API key, simpan, lalu klik TEST KONEKSI (tes memeriksa alamat saja). Kalau kolom dikosongkan, sistem memakai <code>CHATBOT_API_URL</code> dan <code>CHATBOT_API_KEY</code> dari file .env server. Bila layanan mati, Mincy tetap menjawab dengan rekomendasi dari katalog.
        </div>
      </div>
    </div>
  )
}