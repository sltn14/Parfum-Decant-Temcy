import { useState, useEffect, useRef } from 'react'
import { Send, User, RotateCcw, Droplets, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import { API_URL } from '../../config/env'
import useAuthStore from '../../store/authStore'
import toast from 'react-hot-toast'

const SUGGESTIONS = [
  'Rekomendasikan parfum untuk pria suka wangi kayu',
  'Parfum mirip Monaco Royale',
  'Parfum yang paling laris',
  'Parfum fresh di bawah 30rb',
  'Parfum buat kuliah atau kerja',
  'Bedanya EDP dan EDT apa?'
]

const INITIAL_MESSAGE = {
  role: 'assistant',
  content: 'Halo kak, aku Mincy, asisten parfum Decant Temcy.\n\nCeritakan wangi yang kamu suka, atau sebut parfum yang ingin dicari yang mirip. Mincy carikan dari katalog kami, lengkap dengan harga dan stok.'
}

const MAX_CHARS = 1000 // sama dengan batas backend untuk customer

const rupiah = (n) => `Rp${Number(n).toLocaleString('id-ID')}`

// Kartu produk rekomendasi: seluruh kartu bisa diklik menuju halaman produk
function ProductCard({ p }) {
  const hasImage = p.image_filename && p.image_filename !== 'default.png'
  const hasMatch = Number.isFinite(p.match_percent)
  const similar = /^(Notes yang sama|Terinspirasi)/i.test(p.reason || '')
  const accords = String(p.main_accords || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 3)
  const habis = p.in_stock === false
  const meta = [p.concentration, p.gender, p.longevity_display && `Tahan ${p.longevity_display}`].filter(Boolean).join(' · ')
  return (
    <Link to={`/product/${p.product_id}`} className="chat-pcard" style={{
      display: 'flex', gap: 14, padding: 12, textDecoration: 'none', color: 'inherit',
      background: 'var(--bg-card)', border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-md)', opacity: habis ? 0.7 : 1, transition: 'border-color .2s ease, transform .2s ease'
    }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-hover)'; e.currentTarget.style.transform = 'translateY(-1px)' }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.transform = 'none' }}>
      <div style={{
        width: 92, height: 92, flexShrink: 0, borderRadius: 'var(--radius-sm)', overflow: 'hidden',
        background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        {hasImage
          ? <img src={`${API_URL}/uploads/products/${p.image_filename}`} alt={p.product_name} loading="lazy"
              onError={e => { e.currentTarget.style.display = 'none' }}
              style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 6, boxSizing: 'border-box' }} />
          : <Droplets size={26} style={{ color: 'var(--text-muted)' }} />}
      </div>
      <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {p.brand}
          </span>
          {hasMatch && (
            <span style={{
              flexShrink: 0, fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999,
              color: 'var(--accent-red-text)', background: 'rgba(240,46,41,0.08)', border: '1px solid rgba(240,46,41,0.22)'
            }}>{similar ? 'Kemiripan' : 'Kecocokan'} {p.match_percent}%</span>
          )}
        </div>
        <div style={{ fontSize: '0.95rem', fontWeight: 800, lineHeight: 1.25 }}>{p.product_name}</div>
        {meta && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{meta}</div>}
        {accords.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 2 }}>
            {accords.map(a => (
              <span key={a} style={{
                fontSize: '0.68rem', padding: '2px 8px', borderRadius: 999,
                border: '1px solid var(--border-default)', color: 'var(--text-secondary, var(--text-muted))'
              }}>{a}</span>
            ))}
          </div>
        )}
        {p.reason && (
          <div style={{
            fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.45, marginTop: 2,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'
          }}>{p.reason}</div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2px 8px', marginTop: 'auto', paddingTop: 6 }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>
            {p.price_1ml > 0 ? <>Mulai {rupiah(p.price_1ml)}<span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>/ml</span></> : 'Lihat harga'}
            {p.price_5ml > 0 && <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}> · 5ml {rupiah(p.price_5ml)}</span>}
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: '0.74rem', fontWeight: 700, color: habis ? 'var(--text-muted)' : 'var(--accent-red-text)', whiteSpace: 'nowrap' }}>
            {habis ? 'Stok habis' : 'Lihat produk'} <ChevronRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  )
}

// Sumber jawaban yang dicari di web. Saran pencarian Google wajib tampil apa adanya, jadi diisolasi di iframe.
function WebSources({ web }) {
  return (
    <div className="chat-web">
      <p>Dicari di web. Info ini di luar data Decant Temcy, sumbernya:</p>
      <ul>
        {web.sources.map(s => (
          <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title}</a></li>
        ))}
      </ul>
      {web.search_html && (
        <iframe title="Saran pencarian Google" srcDoc={`<base target="_blank">${web.search_html}`}
          sandbox="allow-popups allow-popups-to-escape-sandbox" height="56" />
      )}
    </div>
  )
}

export default function ChatbotPage() {
  const { isAuthenticated } = useAuthStore()
  const [messages, setMessages] = useState([INITIAL_MESSAGE])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [sessionId] = useState(() => `session-${Date.now()}`)
  const listRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    // Gulir di dalam daftar pesan saja. scrollIntoView ikut menggulir halaman sampai jawaban tertutup.
    // Yang ditampilkan adalah awal pertanyaan terakhir, supaya jawaban panjang terbaca dari atas.
    const list = listRef.current
    const asked = list?.querySelectorAll('[data-role="user"]')
    const last = asked?.[asked.length - 1]
    if (!last) return
    const top = last.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop - 40
    list.scrollTo({ top, behavior: 'smooth' })
  }, [messages])

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px'
    }
  }, [input])

  const sendMessage = async (text) => {
    const message = text || input.trim()
    if (!message || loading) return

    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: message }])
    setLoading(true)

    try {
      const res = await api.post('/chatbot', {
        message,
        session_id: sessionId,
        supports_web: true // halaman ini menampilkan sumber dan saran pencarian (syarat Google Search)
      })
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: res.data.reply || 'Maaf, saya tidak bisa memproses permintaan kamu.',
        products: Array.isArray(res.data.products) ? res.data.products : [],
        suggestions: Array.isArray(res.data.suggestions) ? res.data.suggestions : [],
        web: res.data.web || null
      }])
    } catch (err) {
      // 503 membawa `reply`; 400 (mis. pesan terlalu panjang) membawa `message`
      const errMsg = err?.response?.data?.reply
        || err?.response?.data?.message
        || 'Maaf, Mincy sedang tidak tersedia. Silakan coba lagi nanti.'
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: errMsg
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async () => {
    try {
      await api.post('/chatbot/reset', { session_id: sessionId })
    } catch {}
    setMessages([INITIAL_MESSAGE])
    setShowResetConfirm(false)
    toast.success('Percakapan direset!')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div style={{
      paddingTop: 'var(--navbar-height)',
      height: '100vh', display: 'flex', flexDirection: 'column',
      background: 'var(--bg-primary)'
    }}>
      <style>{`
        @media (max-width: 768px) {
          .chat-header { padding: 10px 16px !important; }
          .chat-bot-name { font-size: 0.75rem !important; }
          .chat-bot-status { font-size: 0.6rem !important; }
          .chat-reset-btn { font-size: 0.55rem !important; padding: 5px 10px !important; }
          .chat-messages-area { padding: 0 12px !important; }
          .chat-suggestions { padding: 0 12px 10px !important; flex-wrap: nowrap !important; overflow-x: auto !important; }
          .chat-suggestion-btn { font-size: 0.62rem !important; padding: 7px 12px !important; white-space: nowrap !important; flex-shrink: 0 !important; }
          .chat-input-area { padding: 10px 12px !important; }
          .chat-bubble { max-width: 92% !important; font-size: 0.82rem !important; }
          .chat-input-box { font-size: 0.82rem !important; }
        }
      `}</style>

      {/* Header */}
      <div className="chat-header" style={{
        background: 'var(--bg-card)',
        borderBottom: '1px solid var(--border-default)',
        padding: '14px 32px',
        display: 'flex', alignItems: 'center', gap: 14
      }}>
        {/* Avatar */}
        <div style={{
          width: 40, height: 40, borderRadius: '50%',
          background: 'var(--accent-red-solid)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0
        }}>
          <span aria-hidden="true" style={{ fontFamily: 'var(--font-sans)', fontWeight: 800, fontSize: '1.2rem', lineHeight: 1, color: 'white' }}>M</span>
        </div>

        {/* Info */}
        <div style={{ flex: 1 }}>
          <h1 className="sr-only">Konsultasi parfum dengan Mincy</h1>
          <div className="chat-bot-name" style={{
            fontWeight: 900, fontSize: '0.85rem',
            letterSpacing: '0.08em', textTransform: 'uppercase'
          }}>MINCY</div>
          <div className="chat-bot-status" style={{
            fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600
          }}>
            Konsultan parfum
          </div>
        </div>

        {/* Reset Button */}
        {messages.length > 1 && (
          <button
            className="chat-reset-btn"
            onClick={() => setShowResetConfirm(true)}
            title="Reset percakapan"
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px',
              background: 'transparent',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-xs)',
              color: 'var(--text-muted)', fontSize: '0.62rem',
              fontWeight: 800, letterSpacing: '0.04em',
              textTransform: 'uppercase', cursor: 'pointer',
              transition: 'all 0.2s ease', flexShrink: 0
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = 'var(--accent-red)'
              e.currentTarget.style.color = 'var(--accent-red)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'var(--border-default)'
              e.currentTarget.style.color = 'var(--text-muted)'
            }}>
            <RotateCcw size={12} /> RESET
          </button>
        )}
      </div>

      {/* Messages */}
      <div ref={listRef} role="log" aria-label="Percakapan dengan Mincy" tabIndex={0} style={{
        flex: 1, overflowY: 'auto',
        padding: '24px 0',
        display: 'flex', flexDirection: 'column'
      }}>
        <div className="chat-messages-area" style={{
          maxWidth: 800, width: '100%',
          margin: '0 auto', padding: '0 32px',
          display: 'flex', flexDirection: 'column', gap: 16
        }}>
          {messages.map((msg, i) => (
            <div key={i} data-role={msg.role} style={{
              display: 'flex',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              gap: 10, alignItems: 'flex-start',
              animation: 'fadeInUp 0.3s ease'
            }}>
              {/* Avatar */}
              <div style={{
                width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                background: msg.role === 'user'
                  ? 'var(--accent-red-solid)'
                  : 'var(--bg-elevated)',
                border: msg.role === 'assistant' ? '1px solid var(--border-default)' : 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                {msg.role === 'user'
                  ? <User size={14} style={{ color: 'white' }} />
                  : <span aria-hidden="true" style={{ fontFamily: 'var(--font-sans)', fontWeight: 800, fontSize: '0.95rem', lineHeight: 1, color: 'var(--accent-red-text)' }}>M</span>
                }
              </div>

              {/* Bubble + kartu produk rekomendasi */}
              <div style={{
                display: 'flex', flexDirection: 'column', gap: 10, maxWidth: '72%', minWidth: 0,
                alignItems: msg.role === 'user' ? 'flex-end' : 'stretch'
              }}>
              <div className="chat-bubble" style={{
                maxWidth: '100%',
                padding: '12px 16px',
                background: msg.role === 'user'
                  ? 'var(--accent-red-solid)'
                  : 'var(--bg-card)',
                border: msg.role === 'assistant' ? '1px solid var(--border-default)' : 'none',
                borderRadius: msg.role === 'user'
                  ? 'var(--radius-md) var(--radius-xs) var(--radius-md) var(--radius-md)'
                  : 'var(--radius-xs) var(--radius-md) var(--radius-md) var(--radius-md)',
                fontSize: '0.88rem', lineHeight: 1.75,
                color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                fontWeight: 400, whiteSpace: 'pre-wrap'
              }}>
                {msg.content}
              </div>
              {msg.web && <WebSources web={msg.web} />}
              {msg.products?.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {msg.products.map(p => <ProductCard key={p.product_id} p={p} />)}
                </div>
              )}
              {i === messages.length - 1 && !loading && msg.role === 'assistant' && msg.suggestions?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {msg.suggestions.map(sg => (
                    <button key={sg} onClick={() => sendMessage(sg)} style={{
                      padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: 999,
                      background: 'var(--bg-card)', color: 'var(--text-secondary, var(--text-muted))',
                      fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)'
                    }}>{sg}</button>
                  ))}
                </div>
              )}
              </div>
            </div>
          ))}

          {/* Loading dots */}
          {loading && (
            <div style={{
              display: 'flex', gap: 10, alignItems: 'flex-start',
              animation: 'fadeInUp 0.3s ease'
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0
              }}>
                <span aria-hidden="true" style={{ fontFamily: 'var(--font-sans)', fontWeight: 800, fontSize: '0.95rem', lineHeight: 1, color: 'var(--accent-red-text)' }}>M</span>
              </div>
              <div style={{
                padding: '14px 18px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-xs) var(--radius-md) var(--radius-md) var(--radius-md)',
                display: 'flex', gap: 5, alignItems: 'center'
              }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    width: 6, height: 6, borderRadius: '50%',
                    background: 'var(--accent-red-solid)',
                    animation: `dotBounce ${0.9 + i * 0.15}s ease-in-out infinite`,
                    animationDelay: `${i * 0.15}s`
                  }} />
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Suggestions - hanya tampil di awal */}
      {messages.length === 1 && (
        <div className="chat-suggestions" style={{
          maxWidth: 800, width: '100%',
          margin: '0 auto', padding: '0 32px 16px'
        }}>
          <div style={{
            fontSize: '0.62rem', fontWeight: 800,
            letterSpacing: '0.04em', textTransform: 'uppercase',
            color: 'var(--text-muted)', marginBottom: 10
          }}>COBA TANYAKAN:</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SUGGESTIONS.map((s, i) => (
              <button key={i} className="chat-suggestion-btn" onClick={() => sendMessage(s)}
                style={{
                  padding: '7px 14px',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-xs)',
                  color: 'var(--text-muted)', fontSize: '0.78rem',
                  fontWeight: 600, cursor: 'pointer',
                  transition: 'all 0.2s ease', background: 'none',
                  fontFamily: 'var(--font-sans)'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--accent-red)'
                  e.currentTarget.style.color = 'var(--accent-red)'
                  e.currentTarget.style.background = 'rgba(240,46,41,0.04)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border-default)'
                  e.currentTarget.style.color = 'var(--text-muted)'
                  e.currentTarget.style.background = 'none'
                }}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="chat-input-area" style={{
        borderTop: '1px solid var(--border-default)',
        padding: '14px 32px',
        background: 'var(--bg-card)',
      }}>
        <div style={{
          maxWidth: 800, margin: '0 auto',
          display: 'flex', gap: 10, alignItems: 'flex-end'
        }}>
          <div style={{
            flex: 1,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            padding: '11px 16px',
            display: 'flex', alignItems: 'flex-end', gap: 8,
            transition: 'border-color 0.2s ease'
          }}
            onFocusCapture={e => e.currentTarget.style.borderColor = 'var(--accent-red-text)'}
            onBlurCapture={e => e.currentTarget.style.borderColor = 'var(--border-default)'}
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={MAX_CHARS}
              aria-label="Pesan untuk Mincy"
              placeholder="Tanya tentang parfum..."
              rows={1}
              style={{
                flex: 1, background: 'none', border: 'none', outline: 'none', boxShadow: 'none', // cincin fokus ada di kotak pembungkus
                color: 'var(--text-primary)', fontSize: '0.88rem',
                resize: 'none', fontFamily: 'var(--font-sans)',
                lineHeight: 1.6, maxHeight: 120, overflowY: 'auto',
                fontWeight: 400
              }}
            />
            {input.length >= MAX_CHARS * 0.8 && (
              <span style={{
                fontSize: '0.6rem', fontWeight: 700, flexShrink: 0,
                color: input.length >= MAX_CHARS ? 'var(--accent-red-text)' : 'var(--text-muted)'
              }}>
                {input.length}/{MAX_CHARS}
              </span>
            )}
          </div>

          <button
            onClick={() => sendMessage()}
            aria-label="Kirim pesan"
            disabled={!input.trim() || loading}
            style={{
              width: 44, height: 44, borderRadius: 'var(--radius-sm)',
              background: !input.trim() || loading ? 'var(--border-hover)' : 'var(--accent-red-solid)',
              border: 'none', flexShrink: 0,
              cursor: !input.trim() || loading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: !input.trim() || loading ? 'none' : '0 4px 14px rgba(240,46,41,0.3)',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={e => {
              if (input.trim() && !loading) e.currentTarget.style.transform = 'scale(1.05)'
            }}
            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
            <Send size={16} style={{ color: 'white' }} />
          </button>
        </div>
        <p style={{
          textAlign: 'center', fontSize: '0.62rem',
          color: 'var(--text-muted)', marginTop: 8,
          fontWeight: 600, letterSpacing: '0.06em',
          maxWidth: 800, margin: '8px auto 0'
        }}>
          Enter untuk kirim · Shift+Enter baris baru
        </p>
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 24
        }}>
          <div style={{
            background: 'var(--bg-modal)',
            border: '1px solid var(--border-hover)',
            boxShadow: 'var(--shadow-lg)',
            backdropFilter: 'none',
            borderRadius: 'var(--radius-lg)',
            padding: 32, maxWidth: 380, width: '100%',
            textAlign: 'center', animation: 'scaleIn 0.2s ease'
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%',
              background: 'rgba(240,46,41,0.1)',
              border: '1px solid rgba(240,46,41,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <RotateCcw size={20} style={{ color: 'var(--accent-red-text)' }} />
            </div>
            <h3 style={{
              fontWeight: 900, fontSize: '0.95rem',
              textTransform: 'uppercase', letterSpacing: '-0.01em', marginBottom: 10
            }}>RESET PERCAKAPAN?</h3>
            <p style={{
              color: 'var(--text-muted)', fontSize: '0.82rem',
              lineHeight: 1.7, marginBottom: 24, fontWeight: 400
            }}>
              Seluruh riwayat percakapan akan dihapus dan Mincy akan memulai dari awal.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setShowResetConfirm(false)}
                style={{
                  flex: 1, padding: '11px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-secondary)', fontWeight: 800,
                  fontSize: '0.7rem', letterSpacing: '0.04em', textTransform: 'uppercase',
                  cursor: 'pointer'
                }}>BATAL</button>
              <button
                onClick={handleReset}
                style={{
                  flex: 1, padding: '11px',
                  background: 'var(--accent-red-solid)', color: 'white',
                  borderRadius: 'var(--radius-sm)', fontWeight: 800,
                  fontSize: '0.7rem', letterSpacing: '0.04em', textTransform: 'uppercase',
                  border: 'none', cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(240,46,41,0.3)'
                }}>RESET</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}