import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import LoopVideo from '../../components/common/LoopVideo'
import { ArrowRight, ChevronRight, ChevronLeft, Heart, Droplets } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import useAuthStore from '../../store/authStore'

import { API_URL } from '../../config/env'

const formatRupiah = (num) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num)

const useInView = (threshold = 0.1) => {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setInView(true) },
      { threshold }
    )
    if (ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [])
  return [ref, inView]
}

const ProductCard = ({ product, index }) => {
  const [ref, inView] = useInView()
  const [hovered, setHovered] = useState(false)
  const [isFav, setIsFav] = useState(false)
  const [favLoading, setFavLoading] = useState(false)
  const { isAuthenticated } = useAuthStore()
  const navigate = useNavigate()
  const hasImage = product.image_filename && product.image_filename !== 'default.png'

  useEffect(() => {
    if (!isAuthenticated) return
    api.get(`/favorites/check/${product.product_id}`)
      .then(res => setIsFav(res.data.is_favorite))
      .catch(() => {})
  }, [product.product_id, isAuthenticated])

  const handleFav = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isAuthenticated) { toast.error('Login dulu untuk menyimpan favorit'); navigate('/login'); return }
    setFavLoading(true)
    try {
      const res = await api.post('/favorites/toggle', { product_id: product.product_id })
      setIsFav(res.data.is_favorite)
      toast.success(res.data.is_favorite ? 'Ditambahkan ke favorit!' : 'Dihapus dari favorit')
    } catch { toast.error('Gagal') }
    finally { setFavLoading(false) }
  }

  return (
    <Link to={`/product/${product.product_id}`} ref={ref}
      style={{
        background: 'var(--bg-card)',
        border: `1px solid ${hovered ? 'rgba(240,46,41,0.5)' : 'var(--border-default)'}`,
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden', display: 'block',
        opacity: inView ? 1 : 0,
        transform: inView ? 'translateY(0)' : 'translateY(24px)',
        transition: `opacity 0.5s ease ${index * 0.08}s, transform 0.5s ease ${index * 0.08}s, border-color 0.3s, box-shadow 0.3s`,
        boxShadow: hovered ? '0 20px 50px rgba(0,0,0,0.5), 0 0 0 1px rgba(240,46,41,0.15)' : 'none',
        textDecoration: 'none', position: 'relative'
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Image */}
      <div className="product-card-img" style={{
        height: 200,
        background: hasImage ? 'var(--bg-elevated)' : 'linear-gradient(135deg, var(--bg-elevated), var(--bg-card))',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        position: 'relative', overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute', inset: 0,
          background: hovered ? 'radial-gradient(circle at center, rgba(240,46,41,0.1) 0%, transparent 70%)' : 'transparent',
          transition: '400ms ease', zIndex: 1
        }} />

        {product.sold_count > 50 && (
          <div style={{
            position: 'absolute', top: 12, left: 12, zIndex: 2,
            background: 'var(--accent-red)',
            color: 'white', fontSize: '0.6rem', fontWeight: 800,
            letterSpacing: '0.12em', textTransform: 'uppercase',
            padding: '4px 10px', borderRadius: 'var(--radius-xs)',
            animation: 'pulse-glow-sm 2.5s infinite'
          }}>BEST SELLER</div>
        )}

        {hasImage ? (
          <img
            src={`${API_URL}/uploads/products/${product.image_filename}`}
            alt={product.product_name}
            style={{
              maxHeight: '85%', maxWidth: '85%',
              objectFit: 'contain', position: 'relative', zIndex: 1,
              transform: hovered ? 'scale(1.08) translateY(-4px)' : 'scale(1)',
              filter: hovered ? 'drop-shadow(0 8px 20px rgba(240,46,41,0.25))' : 'none',
              transition: '400ms cubic-bezier(0.4,0,0.2,1)'
            }}
          />
        ) : (
          <div style={{
            fontSize: '4rem', position: 'relative', zIndex: 1,
            transform: hovered ? 'scale(1.2) translateY(-5px)' : 'scale(1)',
            filter: hovered ? 'drop-shadow(0 8px 20px rgba(240,46,41,0.25))' : 'none',
            transition: '400ms cubic-bezier(0.4,0,0.2,1)',
            animation: 'float 4s ease-in-out infinite'
          }}>🧴</div>
        )}

        {/* Heart / Favorite Button */}
        <button
          onClick={handleFav}
          disabled={favLoading}
          style={{
            position: 'absolute', top: 10, right: 10, zIndex: 3,
            width: 32, height: 32, borderRadius: '50%',
            background: isFav ? 'var(--accent-red)' : 'rgba(6,6,10,0.6)',
            border: `1px solid ${isFav ? 'var(--accent-red)' : 'rgba(255,255,255,0.15)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: favLoading ? 'not-allowed' : 'pointer',
            backdropFilter: 'blur(4px)',
            transition: 'all 0.2s ease',
            opacity: favLoading ? 0.6 : 1
          }}
          onMouseEnter={e => { if (!favLoading) e.currentTarget.style.transform = 'scale(1.15)' }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)' }}
        >
          <Heart
            size={15}
            fill={isFav ? 'white' : 'none'}
            color={isFav ? 'white' : 'rgba(255,255,255,0.85)'}
          />
        </button>

        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          padding: '10px 14px', zIndex: 2,
          background: 'linear-gradient(to top, rgba(6,6,10,0.95), transparent)',
          transform: hovered ? 'translateY(0)' : 'translateY(100%)',
          transition: '300ms ease', textAlign: 'center'
        }}>
          <span style={{
            fontSize: '0.68rem', fontWeight: 800,
            letterSpacing: '0.15em', color: 'white',
            textTransform: 'uppercase'
          }}>LIHAT DETAIL →</span>
        </div>
      </div>

      {/* Body */}
      <div className="product-card-body" style={{ padding: '16px 18px 18px' }}>
        <div className="product-card-brand" style={{
          fontSize: '0.65rem', fontWeight: 800,
          letterSpacing: '0.15em', textTransform: 'uppercase',
          color: 'var(--accent-red)', marginBottom: 6
        }}>{product.brand}</div>

        <div className="product-card-name" style={{
          fontWeight: 700, fontSize: '0.9rem',
          color: 'var(--text-primary)', marginBottom: 6,
          lineHeight: 1.3, letterSpacing: '-0.01em'
        }}>{product.product_name}</div>

        <div className="product-card-meta" style={{
          fontSize: '0.74rem', color: 'var(--text-muted)',
          marginBottom: 14, fontWeight: 500
        }}>
          {product.concentration}
          {product.concentration && product.gender ? ' · ' : ''}
          {product.gender}
        </div>

        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          paddingTop: 12, borderTop: '1px solid var(--border-default)'
        }}>
          <div>
            <div style={{
              fontSize: '0.65rem', color: 'var(--text-muted)',
              fontWeight: 600, marginBottom: 2, letterSpacing: '0.05em'
            }}>MULAI DARI</div>
            <div className="product-card-price" style={{
              fontWeight: 800, fontSize: '0.9rem',
              color: hovered ? 'var(--accent-red)' : 'var(--text-primary)',
              transition: '200ms ease', letterSpacing: '-0.01em'
            }}>
              {formatRupiah(product.price_1ml)}
              <span className="product-card-price-label" style={{ fontSize: '0.68rem', fontWeight: 500, color: 'var(--text-muted)' }}>/ml</span>
            </div>
          </div>
          {product.longevity_display && (
            <span style={{
              fontSize: '0.65rem', fontWeight: 600,
              padding: '4px 10px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-xs)',
              color: 'var(--text-muted)', letterSpacing: '0.04em'
            }}>{product.longevity_display}</span>
          )}
        </div>
      </div>
    </Link>
  )
}

const SkeletonCard = () => (
  <div style={{
    background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)',
    overflow: 'hidden', border: '1px solid var(--border-default)'
  }}>
    <div className="skeleton" style={{ height: 200 }} />
    <div style={{ padding: '16px 18px 18px' }}>
      <div className="skeleton" style={{ height: 10, width: '40%', marginBottom: 10 }} />
      <div className="skeleton" style={{ height: 16, marginBottom: 8 }} />
      <div className="skeleton" style={{ height: 10, width: '55%', marginBottom: 16 }} />
      <div className="skeleton" style={{ height: 1, marginBottom: 12 }} />
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div className="skeleton" style={{ height: 20, width: '45%' }} />
        <div className="skeleton" style={{ height: 22, width: '28%', borderRadius: 4 }} />
      </div>
    </div>
  </div>
)

const Counter = ({ end, suffix = '', duration = 2000 }) => {
  const [count, setCount] = useState(0)
  const [ref, inView] = useInView()
  useEffect(() => {
    if (!inView) return
    let start = 0
    const step = end / (duration / 16)
    const timer = setInterval(() => {
      start += step
      if (start >= end) { setCount(end); clearInterval(timer) }
      else setCount(Math.floor(start))
    }, 16)
    return () => clearInterval(timer)
  }, [inView])
  return <span ref={ref}>{count}{suffix}</span>
}

const MARQUEE_BRANDS = [
  'AFNAN', 'AMTHRA', 'AOERA', 'MAISON MARGIELA',
  'LATTAFA', 'MONTALE', 'INITIO', 'MANCERA',
  'AFNAN', 'AMTHRA', 'AOERA', 'MAISON MARGIELA',
  'LATTAFA', 'MONTALE', 'INITIO', 'MANCERA'
]

// ===== BERANDA: carousel hero, "Paling dicari", aroma, banner chatbot =====
const HOME_CSS = `
  :root {
    --hm-panel: radial-gradient(120% 100% at 80% 0%, #2a1c14 0%, #130e0e 55%, #0a0808 100%);
    --hm-panel-shadow: 0 30px 80px rgba(0,0,0,0.28);
    --hm-fg: #f6efe4; --hm-fg2: rgba(246,239,228,0.74); --hm-line: rgba(246,239,228,0.18);
    --hm-accent: #f3d9a0; --hm-tile: #150f0e; --hm-tile-line: rgba(255,255,255,0.08);
    --hm-shadow: rgba(0,0,0,0.55); --hm-nav-bg: rgba(255,255,255,0.07); --hm-glow: 0.30;
  }
  :root[data-theme="light"] {
    --hm-panel: radial-gradient(120% 100% at 80% 0%, #fdf8ef 0%, #f3eadb 55%, #eadcc5 100%);
    --hm-panel-shadow: 0 24px 60px rgba(70,45,10,0.14);
    --hm-fg: #1e1812; --hm-fg2: rgba(30,24,18,0.72); --hm-line: rgba(30,24,18,0.2);
    --hm-accent: #8a5a14; --hm-tile: #f7f0e4; --hm-tile-line: rgba(60,45,25,0.12);
    --hm-shadow: rgba(70,45,10,0.30); --hm-nav-bg: rgba(30,24,18,0.06); --hm-glow: 0.22;
  }

  .hc-wrap { max-width: 1360px; margin: 0 auto; padding: 24px 32px 56px; }
  .hc { position: relative; overflow: hidden; border-radius: 28px; color: var(--hm-fg); user-select: none;
    background: var(--hm-panel); border: 1px solid var(--hm-tile-line); box-shadow: var(--hm-panel-shadow); }
  .hc-track { display: flex; touch-action: pan-y; will-change: transform; }
  .hc-track.anim { transition: transform .6s cubic-bezier(.22,.8,.2,1); }
  .hc-slide { box-sizing: border-box; flex: 0 0 100%; min-width: 0; position: relative; display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 32px;
    min-height: 540px; padding: 48px 72px; }
  .hc-glow { position: absolute; right: 4%; top: 50%; width: 560px; height: 560px; transform: translateY(-50%);
    background: radial-gradient(circle, rgba(var(--g), var(--hm-glow)), transparent 62%); filter: blur(6px); pointer-events: none; }
  .hc-text { position: relative; z-index: 1; max-width: 500px; }
  .hc-tag { display: inline-flex; align-items: center; gap: 8px; font-size: 0.78rem; font-weight: 600;
    color: var(--hm-fg); padding: 6px 13px; border: 1px solid rgba(var(--g), 0.55); border-radius: 999px; margin-bottom: 22px; }
  .hc-tag i { width: 6px; height: 6px; border-radius: 50%; background: rgb(var(--g)); }
  .hc-title { font-family: var(--font-sans); font-weight: 800; letter-spacing: -0.02em;
    font-size: clamp(2rem, 3.9vw, 3.4rem); line-height: 1.06; letter-spacing: -0.025em; margin: 0 0 14px; color: var(--hm-fg); }
  .hc-meta { font-size: 0.95rem; line-height: 1.65; color: var(--hm-fg2); margin: 0; max-width: 44ch; }
  .hc-price { font-size: 1rem; font-weight: 600; margin: 18px 0 28px; }
  .hc-cta { display: flex; align-items: center; gap: 26px; flex-wrap: wrap; margin-top: 28px; }
  .hc-price + .hc-cta { margin-top: 0; }
  .hc-btn { display: inline-flex; align-items: center; gap: 10px; padding: 14px 28px; border-radius: var(--radius-sm);
    background: var(--accent-red); color: #fff; font-weight: 700; font-size: 0.9rem; text-decoration: none;
    box-shadow: 0 6px 24px rgba(240,46,41,0.30); transition: transform .2s ease, background .2s ease; }
  .hc-btn:hover { transform: translateY(-2px); background: var(--accent-red-hover); }
  .hc-link { color: var(--hm-fg); font-weight: 600; font-size: 0.9rem; text-decoration: none; padding: 3px 0;
    border-bottom: 1px solid var(--hm-line); transition: border-color .2s ease; }
  .hc-link:hover { border-color: var(--hm-fg); }
  .hc-btn:focus-visible, .hc-link:focus-visible, .hc-nav:focus-visible, .hc-dot:focus-visible, .pc:focus-visible,
  .ac-chip:focus-visible, .cb-btn:focus-visible { outline: 2px solid var(--hm-accent); outline-offset: 3px; }
  .hc-art { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; perspective: 1000px; }
  .hc-tilt { width: min(460px, 100%); transition: transform .3s ease-out; transform-style: preserve-3d; }
  .hc-img { display: block; width: 100%; aspect-ratio: 1; object-fit: contain; pointer-events: none;
    filter: drop-shadow(0 28px 36px var(--hm-shadow)); }
  .hc-promo { box-sizing: border-box; position: relative; z-index: 1; width: min(420px, 100%); padding: 36px 32px; border-radius: 20px;
    border: 1px dashed rgba(var(--g), 0.7); background: rgba(var(--g), 0.08); text-align: center; }
  .hc-promo-big { font-family: var(--font-sans); font-weight: 800; letter-spacing: -0.02em; font-size: clamp(3rem, 6vw, 4.6rem); line-height: 1; margin-bottom: 14px; }
  .hc-promo-code { display: inline-block; padding: 8px 16px; border-radius: 8px; background: var(--hm-nav-bg);
    font-weight: 700; letter-spacing: 0.12em; font-size: 1rem; color: var(--accent-red); }
  .hc-nav { position: absolute; top: 50%; transform: translateY(-50%); z-index: 3; width: 44px; height: 44px;
    border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer;
    color: var(--hm-fg); background: var(--hm-nav-bg); border: 1px solid var(--hm-line); transition: background .2s ease; }
  .hc-nav:hover { background: var(--hm-line); }
  .hc-prev { left: 18px; } .hc-next { right: 18px; }
  .hc-dots { position: absolute; left: 0; right: 0; bottom: 22px; z-index: 3; display: flex; justify-content: center; gap: 8px; }
  .hc-dot { height: 6px; width: 6px; border-radius: 999px; border: 0; padding: 0; cursor: pointer;
    background: var(--hm-line); transition: width .3s ease, background .3s ease; }
  .hc-dot[aria-current="true"] { width: 28px; background: var(--hm-accent); }
  .hc-skel { min-height: 540px; border-radius: 28px; background: var(--bg-card); border: 1px solid var(--border-default); }
  .hc-trio { position: relative; z-index: 1; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; width: 100%; }
  .hc-trio .pc { min-height: 250px; }

  /* kartu produk (dipakai di hero dan "Paling dicari") */
  .pc { box-sizing: border-box; position: relative; display: flex; flex-direction: column; min-height: 250px;
    border-radius: 20px; background: var(--hm-tile); border: 1px solid var(--hm-tile-line); color: var(--hm-fg);
    text-decoration: none; overflow: hidden; transition: border-color .25s ease, box-shadow .25s ease; }
  .pc:hover { border-color: var(--hm-accent); box-shadow: 0 14px 34px rgba(0,0,0,0.18); }
  .pc-feature { grid-row: span 2; min-height: 516px; }
  .pc-art { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center;
    padding: 22px 18px 8px; perspective: 900px; }
  .pc-img { width: 100%; height: 100%; max-height: 100%; object-fit: contain; pointer-events: none;
    transition: transform .3s ease-out; filter: drop-shadow(0 14px 18px var(--hm-shadow)); }
  .pc-rank { position: absolute; top: 12px; left: 18px; font-family: var(--font-sans); font-weight: 800; letter-spacing: -0.02em;
    font-size: 1.5rem; line-height: 1; color: var(--accent-red); }
  .pc-info { padding: 4px 18px 16px; }
  .pc-name { font-weight: 700; font-size: 0.95rem; line-height: 1.3; margin-bottom: 2px; }
  .pc-brand { font-size: 0.8rem; color: var(--hm-fg2); }
  .pc-meta { font-size: 0.75rem; color: var(--text-muted); margin-top: 6px; }

  /* judul bagian: dipakai Untukmu, Paling dicari, Katalog */
  .pd { max-width: 1360px; margin: 0 auto; padding: 24px 32px 64px; }
  .pd-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 24px; }
  .pd-title { font-family: var(--font-sans); font-weight: 800; letter-spacing: -0.02em; font-size: clamp(1.7rem, 3vw, 2.4rem);
    letter-spacing: -0.02em; margin: 0 0 6px; color: var(--text-primary); }
  .pd-sub { margin: 0; font-size: 0.92rem; color: var(--text-muted); }
  .pd-all { font-size: 0.88rem; font-weight: 600; color: var(--accent-red); text-decoration: none; white-space: nowrap; }
  .pd-all:hover { text-decoration: underline; text-underline-offset: 4px; }

  /* rak "Paling dicari": satu baris, ukuran sama */
  .sf { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 18px; }
  .sf-item { display: block; min-width: 0; color: var(--text-primary); text-decoration: none; }
  .sf-art { position: relative; aspect-ratio: 1 / 1.08; border-radius: 18px; overflow: hidden; perspective: 800px;
    display: flex; align-items: center; justify-content: center;
    background: var(--hm-tile); border: 1px solid var(--hm-tile-line); transition: border-color .25s ease; }
  .sf-art::after { content: ''; position: absolute; left: 24%; right: 24%; bottom: 9%; height: 12px; border-radius: 50%;
    background: radial-gradient(ellipse at center, var(--hm-shadow), transparent 70%); filter: blur(5px); opacity: .7; }
  .sf-item:hover .sf-art, .sf-item:focus-visible .sf-art { border-color: var(--hm-accent); }
  .sf-img { position: relative; z-index: 1; width: 82%; height: 78%; object-fit: contain; pointer-events: none;
    transition: transform .3s ease-out; filter: drop-shadow(0 10px 14px var(--hm-shadow)); }
  .sf-ph { position: relative; z-index: 1; color: var(--text-muted); opacity: .5; }
  .sf-rank { position: absolute; z-index: 2; top: 10px; left: 14px; font-family: var(--font-sans); font-weight: 800; letter-spacing: -0.02em;
    font-size: 1.15rem; line-height: 1; color: var(--text-muted); }
  .sf-art.top .sf-rank { color: var(--accent-red); }
  .sf-name { margin-top: 12px; font-size: 0.92rem; font-weight: 700; line-height: 1.3; }
  .sf-brand { margin-top: 2px; font-size: 0.8rem; color: var(--text-muted); }
  .sf-price { margin-top: 6px; font-size: 0.8rem; color: var(--text-secondary); }

  /* indeks aroma: teks saja, garis tipis */
  .ai { max-width: 1360px; margin: 0 auto; padding: 8px 32px 72px; }
  .ai-title { font-family: var(--font-sans); font-weight: 800; letter-spacing: -0.02em; font-size: clamp(1.5rem, 2.6vw, 2rem);
    letter-spacing: -0.02em; margin: 0 0 8px; color: var(--text-primary); }
  .ai-sub { margin: 0 0 22px; font-size: 0.92rem; color: var(--text-muted); }
  .ai-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  .ai-item { position: relative; overflow: hidden; display: flex; align-items: flex-end; justify-content: space-between; gap: 12px;
    min-height: 118px; padding: 20px; border-radius: 16px; background: var(--bg-card); border: 1px solid var(--border-default);
    color: var(--text-primary); text-decoration: none;
    transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease; }
  .ai-item::before { content: ''; position: absolute; top: -46px; right: -46px; width: 130px; height: 130px; border-radius: 50%;
    background: var(--dot); opacity: .16; transition: opacity .3s ease, transform .35s ease; }
  .ai-item:hover, .ai-item:focus-visible { transform: translateY(-3px); border-color: var(--dot); box-shadow: var(--shadow-lg); outline: none; }
  .ai-item:hover::before, .ai-item:focus-visible::before { opacity: .28; transform: scale(1.15); }
  .ai-name { display: block; position: relative; font-weight: 800; letter-spacing: -0.01em; font-size: 1.1rem; }
  .ai-desc { display: block; position: relative; margin-top: 4px; font-size: 0.78rem; color: var(--text-muted); line-height: 1.4; }
  .ai-arrow { flex-shrink: 0; color: var(--text-muted); opacity: 0; transform: translateX(-6px);
    transition: opacity .25s ease, transform .25s ease; }
  .ai-item:hover .ai-arrow, .ai-item:focus-visible .ai-arrow { opacity: 1; transform: none; }

  .cb { max-width: 1360px; margin: 0 auto; padding: 0 32px 88px; }
  .cb-in { display: flex; align-items: center; justify-content: space-between; gap: 32px; flex-wrap: wrap;
    padding: 44px 48px; border-radius: 24px; background: var(--bg-card); border: 1px solid var(--border-default); }
  .cb-title { font-family: var(--font-sans); font-weight: 800; letter-spacing: -0.02em; font-size: clamp(1.6rem, 3vw, 2.3rem);
    letter-spacing: -0.02em; margin: 0 0 10px; color: var(--text-primary); }
  .cb-desc { margin: 0; max-width: 46ch; font-size: 0.95rem; line-height: 1.7; color: var(--text-secondary); }
  .cb-btn { display: inline-flex; align-items: center; gap: 10px; padding: 14px 28px; border-radius: var(--radius-sm);
    background: var(--accent-red); color: #fff; font-weight: 700; font-size: 0.9rem; text-decoration: none;
    box-shadow: 0 6px 24px rgba(240,46,41,0.28); transition: transform .2s ease, background .2s ease; }
  .cb-btn:hover { transform: translateY(-2px); background: var(--accent-red-hover); }

  @keyframes hvRise { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: none; } }

  @media (max-width: 1100px) {
    .sf { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .ai-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 900px) {
    .sf { grid-template-columns: none; }
    .hc-wrap { padding: 12px 16px 36px; }
    .hc-slide { grid-template-columns: minmax(0, 1fr); gap: 4px; min-height: 0; padding: 22px 22px 64px; }
    .hc-art, .hc-trio { order: -1; }
    .hc-tilt { width: min(240px, 66%); }
    .hc-glow { right: auto; left: 50%; top: 120px; width: 320px; height: 320px; transform: translate(-50%, -50%); }
    .hc-title { font-size: 1.9rem; }
    .hc-promo { padding: 24px 20px; }
    .hc-nav { display: none; }
    .hc-skel { min-height: 460px; }
    .hc-trio { gap: 8px; margin-bottom: 14px; }
    .hc-trio .pc { min-height: 170px; }
    .hc-trio .pc-info { padding: 2px 10px 10px; }
    .hc-trio .pc-name { font-size: 0.74rem; }
    .hc-trio .pc-brand { display: none; }
    .pd { padding: 8px 16px 44px; }
    .sf { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 16px; margin: 0 -16px; padding: 0 16px 6px;
      scrollbar-width: none; }
    .sf::-webkit-scrollbar { display: none; }
    .sf-item { flex: 0 0 42%; scroll-snap-align: start; }
    .pc { min-height: 230px; }
    .ai { padding: 8px 16px 44px; }
    .ai-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .ai-item { min-height: 104px; padding: 16px; }
    .ai-name { font-size: 1.05rem; }
    .ai-arrow { display: none; }
    .cb { padding: 0 16px 56px; }
    .cb-in { padding: 28px 22px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .hc-track.anim, .hc-tilt, .pc-img { transition: none !important; }
  }
`

const AROMA_FAMILIES = [
  { label: 'Floral', desc: 'Mawar, melati, bunga putih', dot: '#c0587e' },
  { label: 'Woody', desc: 'Cedar, sandalwood, oud', dot: '#8a5a2b' },
  { label: 'Citrus', desc: 'Lemon, jeruk, bergamot', dot: '#d9a81e' },
  { label: 'Spicy', desc: 'Lada, kayu manis, kapulaga', dot: '#c8452a' },
  { label: 'Aquatic', desc: 'Angin laut, air, garam', dot: '#2f86ad' },
  { label: 'Fresh', desc: 'Daun hijau, mint, teh', dot: '#3f9a63' },
  { label: 'Vanilla', desc: 'Manis, hangat, gourmand', dot: '#c9a46a' },
  { label: 'Musky', desc: 'Musk, amber, bedak lembut', dot: '#8d7a85' }
]

const rupiah = (n) => 'Rp' + Number(n).toLocaleString('id-ID')
const hasImg = (p) => !!(p && p.image_filename && p.image_filename !== 'default.png')
const imgSrc = (p) => `${API_URL}/uploads/products/${p.image_filename}`
const accordsOf = (p, n = 2) =>
  (p.main_accords || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, n).join(', ')

const tiltOn = (e, el, deg = 18) => {
  if (!el) return
  const r = e.currentTarget.getBoundingClientRect()
  const px = (e.clientX - r.left) / r.width - 0.5
  const py = (e.clientY - r.top) / r.height - 0.5
  el.style.transform = `rotateY(${px * deg}deg) rotateX(${-py * deg * 0.7}deg)`
}

const TiltImage = ({ product }) => {
  const ref = useRef(null)
  return (
    <div className="hc-art"
      onMouseMove={(e) => tiltOn(e, ref.current, 20)}
      onMouseLeave={() => { if (ref.current) ref.current.style.transform = '' }}>
      <div className="hc-tilt" ref={ref}>
        <img className="hc-img" src={imgSrc(product)} alt={product.product_name} draggable={false} />
      </div>
    </div>
  )
}

// Kartu produk: satu foto per kartu, tidak saling menimpa
const ProductTile = ({ p, rank, feature = false, showPrice = true }) => {
  const ref = useRef(null)
  return (
    <Link to={`/product/${p.product_id}`} className={`pc${feature ? ' pc-feature' : ''}`}
      onMouseMove={(e) => tiltOn(e, ref.current, 14)}
      onMouseLeave={() => { if (ref.current) ref.current.style.transform = '' }}>
      <div className="pc-art">
        {rank ? <span className="pc-rank">{rank}</span> : null}
        {hasImg(p) && <img ref={ref} className="pc-img" src={imgSrc(p)} alt={p.product_name} loading="lazy" draggable={false} />}
      </div>
      <div className="pc-info">
        <div className="pc-name">{p.product_name}</div>
        <div className="pc-brand">{p.brand}</div>
        {showPrice && (p.sold_count > 0 || p.price_1ml) && (
          <div className="pc-meta">
            {p.sold_count > 0 ? `Terjual ${p.sold_count}` : ''}
            {p.sold_count > 0 && p.price_1ml ? ', ' : ''}
            {p.price_1ml ? `mulai ${rupiah(p.price_1ml)}/ml` : ''}
          </div>
        )}
      </div>
    </Link>
  )
}

// Rak "Paling dicari": satu foto per kartu, ukuran sama, tilt halus
const ShelfItem = ({ p, rank }) => {
  const ref = useRef(null)
  return (
    <Link to={`/product/${p.product_id}`} className="sf-item"
      onMouseMove={(e) => tiltOn(e, ref.current, 12)}
      onMouseLeave={() => { if (ref.current) ref.current.style.transform = '' }}>
      <div className={`sf-art${rank === 1 ? ' top' : ''}`}>
        <span className="sf-rank">{rank}</span>
        {hasImg(p)
          ? <img ref={ref} className="sf-img" src={imgSrc(p)} alt={p.product_name} loading="lazy" draggable={false} />
          : <Droplets className="sf-ph" size={32} />}
      </div>
      <div className="sf-name">{p.product_name}</div>
      <div className="sf-brand">{p.brand}</div>
      {(p.price_1ml || p.sold_count > 0) && (
        <div className="sf-price">
          {p.price_1ml ? `Mulai ${rupiah(p.price_1ml)}/ml` : ''}
          {p.price_1ml && p.sold_count > 0 ? ' · ' : ''}
          {p.sold_count > 0 ? `${p.sold_count} terjual` : ''}
        </div>
      )}
    </Link>
  )
}

const HeroCarousel = ({ slides }) => {
  const n = slides.length
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const drag = useRef({ x: 0, y: 0, on: false, moved: false })
  const trackRef = useRef(null)
  const reduce = typeof window !== 'undefined' && !!window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const cur = Math.min(idx, n - 1)
  const go = (k) => setIdx(((k % n) + n) % n)

  useEffect(() => {
    if (paused || reduce || n < 2) return
    const t = setInterval(() => setIdx((v) => (v + 1) % n), 6500)
    return () => clearInterval(t)
  }, [paused, reduce, n])

  const onDown = (e) => {
    if (n < 2) return
    drag.current = { x: e.clientX, y: e.clientY, on: true, moved: false }
  }
  const onMove = (e) => {
    const d = drag.current
    if (!d.on) return
    const ddx = e.clientX - d.x
    if (!d.moved && Math.abs(ddx) > 8 && Math.abs(ddx) > Math.abs(e.clientY - d.y)) {
      d.moved = true
      setDragging(true)
    }
    if (d.moved) setDx(ddx)
  }
  const onUp = (e) => {
    const d = drag.current
    if (!d.on) return
    d.on = false
    if (d.moved) {
      const ddx = e.clientX - d.x
      if (ddx < -60) go(cur + 1)
      else if (ddx > 60) go(cur - 1)
    }
    setDx(0)
    setDragging(false)
  }
  const swallowClick = (e) => {
    if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false }
  }
  const onKey = (e) => {
    if (e.key === 'ArrowLeft') go(cur - 1)
    if (e.key === 'ArrowRight') go(cur + 1)
  }

  return (
    <div className="hc" role="region" aria-roledescription="carousel" aria-label="Sorotan toko" tabIndex={0}
      onKeyDown={onKey}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div ref={trackRef} className={`hc-track${dragging ? '' : ' anim'}`}
        style={{ transform: `translateX(calc(${-cur * 100}% + ${dx}px))` }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp}
        onPointerCancel={onUp} onPointerLeave={onUp} onClickCapture={swallowClick}>
        {slides.map((s, k) => (
          <div key={s.key} className="hc-slide" style={{ '--g': s.glow }}
            role="group" aria-roledescription="slide" aria-label={`${k + 1} dari ${n}`}
            aria-hidden={k !== cur}>
            <div className="hc-glow" />
            <div className="hc-text">
              <span className="hc-tag"><i />{s.tag}</span>
              <h2 className="hc-title">{s.title}</h2>
              {s.meta && <p className="hc-meta">{s.meta}</p>}
              {s.price && <div className="hc-price">{s.price}</div>}
              <div className="hc-cta">
                <Link to={s.href} className="hc-btn" tabIndex={k === cur ? 0 : -1}>
                  {s.cta} <ArrowRight size={16} />
                </Link>
                {s.href2 && <Link to={s.href2} className="hc-link" tabIndex={k === cur ? 0 : -1}>{s.cta2}</Link>}
              </div>
            </div>
            {s.art}
          </div>
        ))}
      </div>

      {n > 1 && (
        <>
          <button type="button" className="hc-nav hc-prev" aria-label="Slide sebelumnya" onClick={() => go(cur - 1)}>
            <ChevronLeft size={20} />
          </button>
          <button type="button" className="hc-nav hc-next" aria-label="Slide berikutnya" onClick={() => go(cur + 1)}>
            <ChevronRight size={20} />
          </button>
          <div className="hc-dots">
            {slides.map((s, k) => (
              <button key={s.key} type="button" className="hc-dot" aria-label={`Ke slide ${k + 1}`}
                aria-current={k === cur} onClick={() => go(k)} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default function HomePage() {
  const [popular, setPopular] = useState([])
  const [newArrivals, setNewArrivals] = useState([])
  const [forYou, setForYou] = useState(null)
  const [promo, setPromo] = useState(null)
  const { isAuthenticated: isLoggedIn, user: authUser } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [heroVisible, setHeroVisible] = useState(false)

  const [popularRef, popularInView] = useInView()
  const [newRef, newInView] = useInView()
  const [ctaRef, ctaInView] = useInView()
  const [statsRef, statsInView] = useInView()

  useEffect(() => {
    setTimeout(() => setHeroVisible(true), 100)
    fetchData()
  }, [])

  // Rekomendasi personal (hanya untuk pelanggan yang login)
  useEffect(() => {
    if (!isLoggedIn || (authUser && authUser.role && authUser.role !== 'customer')) { setForYou(null); return }
    api.get('/recommendations/personalized')
      .then(res => setForYou(res.data))
      .catch(() => setForYou(null))
  }, [isLoggedIn, authUser])

  const fetchData = async () => {
    try {
      const [popRes, newRes, voucherRes] = await Promise.all([
        api.get('/recommendations/popular'),
        api.get('/products?limit=8'),
        api.get('/vouchers/highlight').catch(() => null)
      ])
      setPopular(popRes.data.products)
      setNewArrivals(newRes.data.products)
      setPromo(voucherRes?.data?.voucher || null)
    } catch {
      toast.error('Gagal memuat produk')
    } finally {
      setLoading(false)
    }
  }

  // Susunan slide hero: dari data toko yang sudah ada
  const trioProducts = popular.filter(hasImg).slice(0, 3)
  const heroSlides = (() => {
    const s = []
    const newest = newArrivals.find(hasImg)
    if (newest) {
      s.push({
        key: 'new', glow: '246,199,122', tag: 'Baru masuk',
        title: newest.product_name,
        meta: `${newest.brand}${accordsOf(newest, 3) ? `. Aroma ${accordsOf(newest, 3)}.` : ''}`,
        price: newest.price_1ml ? `Mulai ${rupiah(newest.price_1ml)} per 1 ml` : null,
        cta: 'Lihat produk', href: `/product/${newest.product_id}`,
        art: <TiltImage product={newest} />
      })
    }
    if (promo) {
      const big = promo.type === 'percentage' ? `${promo.value}%` : rupiah(promo.value)
      const syarat = [
        promo.min_purchase > 0 ? `belanja minimal ${rupiah(promo.min_purchase)}` : null,
        promo.type === 'percentage' && promo.max_discount ? `potongan maksimal ${rupiah(promo.max_discount)}` : null,
        promo.expired_at ? `berlaku sampai ${new Date(promo.expired_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}` : null
      ].filter(Boolean)
      s.push({
        key: 'promo', glow: '240,46,41', tag: 'Promo',
        title: promo.type === 'percentage' ? `Diskon ${promo.value}% untuk pesananmu` : `Potongan ${rupiah(promo.value)} untuk pesananmu`,
        meta: syarat.length ? `Masukkan kode saat checkout, ${syarat.join(', ')}.` : 'Masukkan kode saat checkout.',
        cta: 'Belanja sekarang', href: '/catalog',
        art: (
          <div className="hc-art">
            <div className="hc-promo">
              <div className="hc-promo-big">{big}</div>
              <div className="hc-promo-code">{promo.code}</div>
            </div>
          </div>
        )
      })
    }
    const best = popular.find(hasImg)
    if (best) {
      s.push({
        key: 'best', glow: '240,46,41', tag: 'Paling dicari',
        title: best.product_name,
        meta: `${best.brand}${best.sold_count > 0 ? `. Sudah terjual ${best.sold_count}.` : '.'}`,
        price: best.price_1ml ? `Mulai ${rupiah(best.price_1ml)} per 1 ml` : null,
        cta: 'Lihat produk', href: `/product/${best.product_id}`,
        art: <TiltImage product={best} />
      })
    }
    const mine = forYou?.type === 'personalized' ? forYou.products.find(hasImg) : null
    if (mine) {
      s.push({
        key: 'mine', glow: '214,160,100', tag: 'Cocok untukmu',
        title: mine.product_name,
        meta: mine.match_reasons?.length ? `Sesuai preferensimu: ${mine.match_reasons.join(', ')}.` : mine.brand,
        price: mine.price_1ml ? `Mulai ${rupiah(mine.price_1ml)} per 1 ml` : null,
        cta: 'Lihat produk', href: `/product/${mine.product_id}`,
        art: <TiltImage product={mine} />
      })
    }
    s.push({
      key: 'brand', glow: '246,199,122', tag: 'Decant Temcy',
      title: 'Coba dulu wanginya, sebelum beli botol penuh.',
      meta: 'Parfum dari Afnan, Montale, Maison Margiela, dan brand lain dalam ukuran decant 1 sampai 10 ml.',
      cta: 'Lihat katalog', href: '/catalog', cta2: 'Tanya rekomendasi', href2: '/chatbot',
      art: trioProducts.length > 0
        ? <div className="hc-trio">{trioProducts.map((p) => <ProductTile key={p.product_id} p={p} showPrice={false} />)}</div>
        : <div className="hc-art" />
    })
    return s
  })()

  return (
    <div style={{ paddingTop: 'var(--navbar-height)', background: 'var(--bg-primary)' }}>
      <style>{`
        @media (max-width: 768px) {
          /* Hero */
          .home-hero-section { padding: 0 16px !important; min-height: 80vh !important; }
          .home-hero-h1 { font-size: 2rem !important; line-height: 1.05 !important; margin-bottom: 16px !important; }
          .home-hero-sub { font-size: 0.82rem !important; margin-bottom: 28px !important; }
          .home-hero-ctas { gap: 10px !important; }
          .home-hero-ctas button, .home-hero-ctas a { padding: 12px 20px !important; font-size: 0.7rem !important; }
          .home-hero-orb { display: none !important; }
          /* Stats */
          .home-stats-section { padding: 32px 16px !important; }
          .home-stats-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 10px !important; }
          .home-stats-grid > div { padding: 16px !important; }
          .home-stats-num { font-size: 1.6rem !important; }
          /* Sections */
          .home-section-pad { padding: 0 16px 36px !important; }
          .home-section-header { flex-direction: column !important; align-items: flex-start !important; gap: 8px !important; }
          .home-section-title { font-size: 1.2rem !important; }
          .home-new-section { padding: 36px 16px !important; }
          .home-cats-section { padding: 36px 16px !important; }
          .home-cats-section-title { font-size: 1.2rem !important; }
          /* Banner konsultasi Mincy */
          .home-ai-section { padding: 0 16px 36px !important; }
          .home-ai-inner { padding: 24px 18px !important; flex-direction: column !important; gap: 20px !important; }
          .home-ai-title { font-size: 1.2rem !important; }
          .home-ai-desc { font-size: 0.8rem !important; }
          .home-ai-btn { width: 100% !important; justify-content: center !important; padding: 12px 20px !important; font-size: 0.72rem !important; }
          .home-trust-badges { gap: 12px !important; flex-wrap: wrap !important; }
          .home-trust-badge { font-size: 0.72rem !important; padding: 8px 12px !important; }
          /* Product grids */
          .home-product-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 10px !important; }
          .home-product-grid .product-card-brand { font-size: 0.52rem !important; }
          .home-product-grid .product-card-name { font-size: 0.78rem !important; line-height: 1.2 !important; }
          .home-product-grid .product-card-meta { font-size: 0.62rem !important; margin-bottom: 10px !important; }
          .home-product-grid .product-card-body { padding: 10px 10px 12px !important; }
          .home-product-grid .product-card-img { height: 130px !important; }
          .home-product-grid .product-card-price { font-size: 0.78rem !important; }
          .home-product-grid .product-card-price-label { font-size: 0.58rem !important; }
          /* Categories */
          .home-cats-grid { grid-template-columns: repeat(3, 1fr) !important; gap: 8px !important; }
          .home-cats-grid > a, .home-cats-grid > div { padding: 14px 8px !important; }
          .home-cats-icon { font-size: 1.4rem !important; }
          .home-cats-label { font-size: 0.6rem !important; }
        }
      `}</style>

      {/* ===== HERO CAROUSEL ===== */}
      <style>{HOME_CSS}</style>
      <section className="hc-wrap">
        {loading ? <div className="hc-skel" /> : <HeroCarousel slides={heroSlides} />}
      </section>

      {/* ===== BRAND MARQUEE ===== */}
      <div style={{
        borderTop: '1px solid var(--border-default)',
        borderBottom: '1px solid var(--border-default)',
        padding: '18px 0', overflow: 'hidden',
        background: 'var(--bg-secondary)'
      }}>
        <div style={{
          display: 'flex',
          animation: 'marquee 30s linear infinite'
        }}>
          {MARQUEE_BRANDS.map((brand, i) => (
            <span key={i} style={{
              display: 'inline-flex', alignItems: 'center', gap: 20,
              padding: '0 28px',
              fontSize: '0.65rem', fontWeight: 800,
              letterSpacing: '0.25em', color: 'var(--text-muted)',
              textTransform: 'uppercase', whiteSpace: 'nowrap'
            }}>
              {brand}
              <span style={{ color: 'var(--accent-red)', fontSize: '0.4rem' }}>◆</span>
            </span>
          ))}
        </div>
      </div>

      {/* ===== VIDEO PARFUM ===== */}
      <section className="film-band" aria-label="Tentang decant">
        <LoopVideo />
        <div className="film-copy">
          <h2 className="film-title">Coba Aroma Baru Tanpa Membeli Botol Penuh</h2>
          <p className="film-text">Parfum Incaranmu Dalam Ukuran Decant. Kenali Karakternya di Kulitmu Sebelum Memutuskan Beli Botol Penuh.</p>
          <Link to="/catalog" className="film-btn">Lihat katalog <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* ===== UNTUKMU (REKOMENDASI PERSONAL) ===== */}
      {forYou && (
        <section className="home-section-pad" style={{ padding: '0 32px 64px' }}>
          <div style={{ maxWidth: 1400, margin: '0 auto' }}>
            <div className="pd-head">
              <div>
                <h2 className="pd-title">Untukmu</h2>
                <p className="pd-sub">Dipilih dari preferensi wangi di profilmu.</p>
              </div>
              <Link to="/profile?tab=preference" className="pd-all">Atur preferensi</Link>
            </div>

            {forYou.type === 'personalized' ? (
              <div className="home-product-grid" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: 20
              }}>
                {forYou.products.map((product, i) => (
                  <div key={product.product_id}>
                    <ProductCard product={product} index={i} />
                    {product.match_reasons?.length > 0 && (
                      <div style={{
                        marginTop: 8, fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600
                      }}>
                        Cocok: {product.match_reasons.join(' · ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{
                padding: '28px 24px', borderRadius: 'var(--radius-lg)',
                background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.7
              }}>
                {forYou.has_preferences
                  ? 'Belum ada produk yang cocok dengan preferensimu saat ini. Coba ubah preferensi di profil.'
                  : 'Isi preferensi wangimu (gender, aroma, ketahanan) di profil supaya rekomendasi di sini sesuai seleramu.'}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===== PALING DICARI ===== */}
      <section className="pd" ref={popularRef}>
        <div className="pd-head">
          <div>
            <h2 className="pd-title">Paling dicari</h2>
            <p className="pd-sub">Parfum yang paling sering dipesan di Decant Temcy.</p>
          </div>
          <Link to="/catalog?sort=terlaris" className="pd-all">Lihat semua</Link>
        </div>
        {!loading && popular.length > 0 && (
          <div className="sf">
            {popular.slice(0, 5).map((p, i) => (
              <ShelfItem key={p.product_id} p={p} rank={i + 1} />
            ))}
          </div>
        )}
      </section>

      {/* ===== NEW ARRIVALS ===== */}
      <section className="home-new-section" style={{
        padding: '64px 32px',
        background: 'var(--bg-secondary)',
        borderTop: '1px solid var(--border-default)'
      }} ref={newRef}>
        <div style={{ maxWidth: 1400, margin: '0 auto' }}>
          <div className="pd-head" style={{
            opacity: newInView ? 1 : 0, transform: newInView ? 'none' : 'translateY(16px)', transition: 'all 0.6s ease'
          }}>
            <div>
              <h2 className="pd-title">Katalog</h2>
              <p className="pd-sub">Parfum terbaru yang baru masuk.</p>
            </div>
            <Link to="/catalog" className="pd-all">Lihat semua</Link>
          </div>

          <div className="home-product-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: 20
          }}>
            {loading
              ? [...Array(4)].map((_, i) => <SkeletonCard key={i} />)
              : newArrivals.map((product, i) => (
                <ProductCard key={product.product_id} product={product} index={i} />
              ))
            }
          </div>
        </div>
      </section>

      {/* ===== BERDASARKAN AROMA ===== */}
      <section className="ai">
        <h2 className="ai-title">Cari berdasarkan aroma</h2>
        <p className="ai-sub">Pilih karakter wangi, kami tampilkan parfum dengan aroma utama itu.</p>
        <div className="ai-grid">
          {AROMA_FAMILIES.map(({ label, desc, dot }) => (
            <Link key={label} to={`/catalog?main_accords=${label}`} className="ai-item" style={{ '--dot': dot }}>
              <span style={{ position: 'relative' }}>
                <span className="ai-name">{label}</span>
                <span className="ai-desc">{desc}</span>
              </span>
              <ArrowRight size={16} className="ai-arrow" />
            </Link>
          ))}
        </div>
      </section>

      {/* ===== BANNER CHATBOT ===== */}
      <section className="cb">
        <div className="cb-in">
          <div>
            <h2 className="cb-title">Bingung pilih parfum?</h2>
            <p className="cb-desc">
              Ceritakan wangi yang kamu suka atau untuk apa kamu memakainya.
              Mincy akan mencarikan yang ada di katalog kami.
            </p>
          </div>
          <Link to="/chatbot" className="cb-btn">Tanya Mincy <ArrowRight size={16} /></Link>
        </div>
      </section>

    </div>
  )
}