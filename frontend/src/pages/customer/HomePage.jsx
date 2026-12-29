import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import LoopVideo from '../../components/common/LoopVideo'
import LoadError from '../../components/common/LoadError'
import { ArrowRight, ChevronRight, ChevronLeft, Heart, Droplets, Pause, Play } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import useAuthStore from '../../store/authStore'

import { API_URL } from '../../config/env'

import { BottleIcon } from '../../components/common/Glyphs'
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
    } catch { toast.error('Gagal memperbarui favorit, coba lagi') }
    finally { setFavLoading(false) }
  }

  return (
    <Link to={`/product/${product.product_id}`}
      style={{
        background: 'var(--bg-card)',
        border: `1px solid ${hovered ? 'var(--border-hover)' : 'var(--border-default)'}`,
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden', display: 'block',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        boxShadow: hovered ? 'var(--shadow-md)' : 'none',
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

        {product.sold_count > 50 && (
          <div style={{
            position: 'absolute', top: 12, left: 12, zIndex: 2,
            background: 'var(--accent-red-solid)', color: 'white',
            fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.02em',
            padding: '4px 10px', borderRadius: 'var(--radius-xs)'
          }}>Terlaris</div>
        )}

        {hasImage ? (
          <img
            src={`${API_URL}/uploads/products/${product.image_filename}`}
            alt={product.product_name}
            style={{
              maxHeight: '85%', maxWidth: '85%',
              objectFit: 'contain', position: 'relative', zIndex: 1,
              transform: hovered ? 'scale(1.08) translateY(-4px)' : 'scale(1)',
              transition: '400ms cubic-bezier(0.4,0,0.2,1)'
            }}
          />
        ) : (
          <div style={{
            fontSize: '4rem', position: 'relative', zIndex: 1,
            transform: hovered ? 'scale(1.2) translateY(-5px)' : 'scale(1)',
            transition: '400ms cubic-bezier(0.4,0,0.2,1)'
          }}><BottleIcon /></div>
        )}

        {/* Heart / Favorite Button */}
        <button
          onClick={handleFav}
          disabled={favLoading}
          aria-label={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          aria-pressed={isFav}
          style={{
            position: 'absolute', top: 6, right: 6, zIndex: 3,
            width: 44, height: 44, borderRadius: '50%',
            background: isFav ? 'var(--accent-red-solid)' : 'var(--bg-modal)',
            border: `1px solid ${isFav ? 'var(--accent-red-solid)' : 'var(--border-default)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: favLoading ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease',
            opacity: favLoading ? 0.6 : 1
          }}
          onMouseEnter={e => { if (!favLoading) e.currentTarget.style.transform = 'scale(1.15)' }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)' }}
        >
          <Heart
            size={15}
            fill={isFav ? 'white' : 'none'}
            color={isFav ? 'white' : 'var(--text-secondary)'}
          />
        </button>

        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          padding: '10px 14px', zIndex: 2,
          background: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
          transform: hovered ? 'translateY(0)' : 'translateY(100%)',
          transition: '300ms ease', textAlign: 'center'
        }}>
          <span style={{
            fontSize: '0.68rem', fontWeight: 800,
            letterSpacing: '0.04em', color: 'white',
            textTransform: 'none'
          }}>Lihat detail</span>
        </div>
      </div>

      {/* Body */}
      <div className="product-card-body" style={{ padding: '16px 18px 18px' }}>
        <div className="product-card-brand" style={{
          fontSize: '0.65rem', fontWeight: 800,
          letterSpacing: '0.04em', textTransform: 'uppercase',
          color: 'var(--accent-red-text)', marginBottom: 6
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
            }}>Mulai dari</div>
            <div className="product-card-price" style={{
              fontWeight: 800, fontSize: '0.9rem',
              color: hovered ? 'var(--accent-red-text)' : 'var(--text-primary)',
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

const MARQUEE_BRANDS = [
  'AFNAN', 'AMTHRA', 'AOERA', 'MAISON MARGIELA',
  'LATTAFA', 'MONTALE', 'INITIO', 'MANCERA'
]

// ===== BERANDA: carousel hero, "Paling dicari", aroma, banner chatbot =====
const HOME_CSS = `
  :root {
    --hm-panel: #0c0a0a;
    --hm-panel-shadow: none;
    --hm-fg: #f6f2f0; --hm-fg2: rgba(246,242,240,0.78); --hm-line: rgba(246,242,240,0.22);
    --hm-accent: #F02E29; --hm-tile: #151212; --hm-tile-line: rgba(255,255,255,0.08);
    --hm-shadow: rgba(0,0,0,0.55); --hm-nav-bg: rgba(255,255,255,0.07); --hm-glow: 0.30;
  }
  :root[data-theme="light"] {
    --hm-panel: #f4f0ee;
    --hm-panel-shadow: none;
    --hm-fg: #0f0d0d; --hm-fg2: rgba(15,13,13,0.76); --hm-line: rgba(15,13,13,0.24);
    --hm-accent: #A2120E; --hm-tile: #ffffff; --hm-tile-line: rgba(60,45,25,0.12);
    --hm-shadow: rgba(20,10,10,0.25); --hm-nav-bg: rgba(15,13,13,0.06); --hm-glow: 0.22;
  }

  .hc-wrap { max-width: 1360px; margin: 0 auto; padding: 24px 32px 56px; }
  .hc { position: relative; overflow: hidden; border-radius: 28px; color: var(--hm-fg); user-select: none;
    background: var(--hm-panel); border: 1px solid var(--hm-tile-line); box-shadow: var(--hm-panel-shadow); }
  .hc-track { display: flex; touch-action: pan-y; will-change: transform; }
  .hc-track.anim { transition: transform .6s cubic-bezier(.22,.8,.2,1); }
  .hc-slide { box-sizing: border-box; flex: 0 0 100%; min-width: 0; position: relative; display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 32px;
    min-height: 540px; padding: 48px 72px; }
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
    background: var(--accent-red-solid); color: #fff; font-weight: 700; font-size: 0.9rem; text-decoration: none;
    transition: background .2s ease; }
  .hc-btn:hover { background: var(--accent-red-hover); }
  .hc-link { display: inline-flex; align-items: center; min-height: 44px; color: var(--hm-fg); font-weight: 600; font-size: 0.9rem; text-decoration: none; padding: 3px 0;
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
    font-weight: 700; letter-spacing: 0.04em; font-size: 1rem; color: var(--accent-red-text); }
  .hc-nav { position: absolute; top: 50%; transform: translateY(-50%); z-index: 3; width: 44px; height: 44px;
    border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer;
    color: var(--hm-fg); background: var(--hm-nav-bg); border: 1px solid var(--hm-line); transition: background .2s ease; }
  .hc-nav:hover { background: var(--hm-line); }
  .hc-prev { left: 18px; } .hc-next { right: 18px; }
  .hc-dots { position: absolute; left: 0; right: 0; bottom: 12px; z-index: 3; display: flex; justify-content: center; align-items: center; gap: 0; }
  .hc-toggle { width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; color: var(--hm-fg2); }
  .hc-toggle:hover { color: var(--hm-fg); }
  /* Titik 6px dengan area sentuh 24px: garis tepi transparan ikut bisa diklik */
  .hc-dot { box-sizing: border-box; height: 24px; width: 24px; border-radius: 999px; border: 9px solid transparent; background-clip: padding-box; padding: 0; cursor: pointer;
    background-color: var(--hm-fg2); transition: width .3s ease, background-color .3s ease; }
  .hc-dot[aria-current="true"] { width: 46px; background-color: var(--hm-accent); }
  .hc-skel { min-height: 540px; border-radius: 28px; background: var(--bg-card); border: 1px solid var(--border-default); }
  .hc-trio { position: relative; z-index: 1; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; width: 100%; }
  .hc-trio .pc { min-height: 250px; }

  /* kartu produk (dipakai di hero dan "Paling dicari") */
  .pc { box-sizing: border-box; position: relative; display: flex; flex-direction: column; min-height: 250px;
    border-radius: 20px; background: var(--hm-tile); border: 1px solid var(--hm-tile-line); color: var(--hm-fg);
    text-decoration: none; overflow: hidden; transition: border-color .25s ease, box-shadow .25s ease; }
  .pc:hover { border-color: var(--hm-accent);  }
  .pc-feature { grid-row: span 2; min-height: 516px; }
  .pc-art { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center;
    padding: 22px 18px 8px; perspective: 900px; }
  .pc-img { width: 100%; height: 100%; max-height: 100%; object-fit: contain; pointer-events: none;
    transition: transform .3s ease-out; filter: drop-shadow(0 14px 18px var(--hm-shadow)); }
  .pc-rank { position: absolute; top: 12px; left: 18px; font-family: var(--font-sans); font-weight: 800; letter-spacing: -0.02em;
    font-size: 1.5rem; line-height: 1; color: var(--accent-red-text); }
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
  .pd-all { display: inline-flex; align-items: center; min-height: 44px; font-size: 0.88rem; font-weight: 600; color: var(--accent-red-text); text-decoration: none; white-space: nowrap; }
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
  .sf-art.top .sf-rank { color: var(--accent-red-text); }
  .sf-name { margin-top: 12px; font-size: 0.92rem; font-weight: 700; line-height: 1.3; }
  .sf-brand { margin-top: 2px; font-size: 0.8rem; color: var(--text-muted); }
  .sf-price { margin-top: 6px; font-size: 0.8rem; color: var(--text-secondary); }

  /* indeks aroma: daftar teks berbaris, tanpa kartu */
  .ai { max-width: 1360px; margin: 0 auto; padding: 8px 32px 72px; }
  .ai-title { font-family: var(--font-sans); font-weight: 800; letter-spacing: -0.02em; font-size: clamp(1.5rem, 2.6vw, 2rem);
    margin: 0 0 8px; color: var(--text-primary); }
  .ai-sub { margin: 0 0 22px; font-size: 0.92rem; color: var(--text-muted); }
  .ai-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 48px; border-top: 1px solid var(--border-default); }
  .ai-item { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; min-height: 56px; padding: 16px 4px;
    border-bottom: 1px solid var(--border-default); color: var(--text-primary); text-decoration: none; transition: color .2s ease, border-color .2s ease; }
  .ai-item:hover, .ai-item:focus-visible { border-bottom-color: var(--accent-red); }
  .ai-item:hover .ai-name, .ai-item:focus-visible .ai-name { color: var(--accent-red-text); }
  .ai-item:focus-visible { outline: 2px solid var(--accent-red); outline-offset: 2px; }
  .ai-name { font-weight: 800; letter-spacing: -0.01em; font-size: 1.1rem; }
  .ai-desc { font-size: 0.8rem; color: var(--text-muted); line-height: 1.4; text-align: right; }

  .cb { max-width: 1360px; margin: 0 auto; padding: 0 32px 88px; }
  .cb-in { display: flex; align-items: center; justify-content: space-between; gap: 32px; flex-wrap: wrap;
    padding: 44px 48px; border-radius: 24px; background: #830E0B; color: #fff; }
  .cb-title { font-family: var(--font-sans); font-weight: 800; letter-spacing: -0.02em; font-size: clamp(1.6rem, 3vw, 2.3rem);
    margin: 0 0 10px; color: #fff; }
  .cb-desc { margin: 0; max-width: 46ch; font-size: 0.95rem; line-height: 1.7; color: rgba(255,255,255,0.88); }
  .cb-btn { display: inline-flex; align-items: center; gap: 10px; padding: 14px 28px; border-radius: var(--radius-sm);
    background: #fff; color: #830E0B; font-weight: 700; font-size: 0.9rem; text-decoration: none; transition: background .2s ease; }
  .cb-btn:hover { background: #f1e6e5; }
  .cb-btn:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }

  @keyframes hvRise { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: none; } }

  @media (max-width: 1100px) {
    .sf { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .ai-grid { column-gap: 32px; }
  }
  @media (max-width: 900px) {
    .sf { grid-template-columns: none; }
    .hc-wrap { padding: 12px 16px 36px; }
    .hc-slide { grid-template-columns: minmax(0, 1fr); gap: 4px; min-height: 0; padding: 22px 22px 64px; }
    .hc-art, .hc-trio { order: -1; }
    .hc-tilt { width: min(240px, 66%); }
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
    .ai-grid { grid-template-columns: minmax(0, 1fr); }
    .ai-item { min-height: 52px; padding: 14px 2px; }
    .ai-name { font-size: 1.05rem; }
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

const TiltImage = ({ product, priority = false }) => {
  const ref = useRef(null)
  return (
    <div className="hc-art"
      onMouseMove={(e) => tiltOn(e, ref.current, 20)}
      onMouseLeave={() => { if (ref.current) ref.current.style.transform = '' }}>
      <div className="hc-tilt" ref={ref}>
        <img className="hc-img" src={imgSrc(product)} alt={product.product_name} draggable={false}
          fetchPriority={priority ? 'high' : undefined} />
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
  const [paused, setPaused] = useState(false)      // jeda sementara saat hover atau fokus
  const [stopped, setStopped] = useState(false)    // dihentikan lewat tombol
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const drag = useRef({ x: 0, y: 0, on: false, moved: false })
  const trackRef = useRef(null)
  const reduce = typeof window !== 'undefined' && !!window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const cur = Math.min(idx, n - 1)
  const go = (k) => setIdx(((k % n) + n) % n)

  useEffect(() => {
    if (paused || stopped || reduce || n < 2) return
    const t = setInterval(() => setIdx((v) => (v + 1) % n), 6500)
    return () => clearInterval(t)
  }, [paused, stopped, reduce, n])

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
            inert={k !== cur}>
            <div className="hc-text">
              <span className="hc-tag"><i />{s.tag}</span>
              <h2 className="hc-title">{s.title}</h2>
              {s.meta && <p className="hc-meta">{s.meta}</p>}
              {s.price && <div className="hc-price">{s.price}</div>}
              <div className="hc-cta">
                <Link to={s.href} className="hc-btn" tabIndex={k === cur ? 0 : -1}>
                  {s.cta}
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
            {!reduce && (
              <button type="button" className="hc-toggle" onClick={() => setStopped(v => !v)}
                aria-label={stopped ? 'Putar slide otomatis' : 'Hentikan slide otomatis'}>
                {stopped ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
              </button>
            )}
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
  const [loadError, setLoadError] = useState(false)
  const [heroVisible, setHeroVisible] = useState(false)

  const [popularRef, popularInView] = useInView()
  const [newRef, newInView] = useInView()
  const [ctaRef, ctaInView] = useInView()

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
      setLoadError(false)
    } catch {
      setLoadError(true)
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
        key: 'new', glow: '240,46,41', tag: 'Baru masuk',
        title: newest.product_name,
        meta: `${newest.brand}${accordsOf(newest, 3) ? `. Aroma ${accordsOf(newest, 3)}.` : ''}`,
        price: newest.price_1ml ? `Mulai ${rupiah(newest.price_1ml)} per 1 ml` : null,
        cta: 'Lihat produk', href: `/product/${newest.product_id}`,
        art: <TiltImage product={newest} priority />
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
        key: 'mine', glow: '240,46,41', tag: 'Cocok untukmu',
        title: mine.product_name,
        meta: mine.match_reasons?.length ? `Sesuai preferensimu: ${mine.match_reasons.join(', ')}.` : mine.brand,
        price: mine.price_1ml ? `Mulai ${rupiah(mine.price_1ml)} per 1 ml` : null,
        cta: 'Lihat produk', href: `/product/${mine.product_id}`,
        art: <TiltImage product={mine} />
      })
    }
    s.push({
      key: 'brand', glow: '240,46,41', tag: 'Decant Temcy',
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
      <h1 className="sr-only">Decant Temcy, parfum decant original ukuran 1, 3, 5, dan 10 ml</h1>
      <section className="hc-wrap" aria-label="Sorotan">
        {loading ? <div className="hc-skel" /> : loadError
          ? <LoadError what="produk" onRetry={() => { setLoading(true); fetchData() }} />
          : <HeroCarousel slides={heroSlides} />}
      </section>

      {/* ===== BRAND MARQUEE ===== */}
      <div style={{
        borderTop: '1px solid var(--border-default)',
        borderBottom: '1px solid var(--border-default)',
        padding: '18px 0', overflow: 'hidden',
        background: 'var(--bg-secondary)'
      }}>
        <div style={{
          display: 'flex', flexWrap: 'wrap', justifyContent: 'center', rowGap: 8
        }}>
          {MARQUEE_BRANDS.map((brand, i) => (
            <span key={i} style={{
              display: 'inline-flex', alignItems: 'center', gap: 20,
              padding: '0 28px',
              fontSize: '0.65rem', fontWeight: 800,
              letterSpacing: '0.04em', color: 'var(--text-muted)',
              textTransform: 'uppercase', whiteSpace: 'nowrap'
            }}>
              {brand}
              <span style={{ color: 'var(--accent-red-text)', fontSize: '0.4rem' }}>◆</span>
            </span>
          ))}
        </div>
      </div>

      {/* ===== VIDEO PARFUM ===== */}
      <section className="film-band" aria-label="Tentang decant">
        <LoopVideo />
        <div className="film-copy">
          <h2 className="film-title">Coba aroma baru tanpa membeli botol penuh</h2>
          <p className="film-text">Parfum incaranmu dalam ukuran decant. Kenali karakternya di kulitmu sebelum memutuskan beli botol penuh.</p>
          <ul className="ml-scale" aria-label="Ukuran decant yang tersedia">
            <li style={{ left: '0%' }}>1 ml</li>
            <li style={{ left: '22.2%' }}>3 ml</li>
            <li style={{ left: '44.4%' }}>5 ml</li>
            <li style={{ left: '100%' }}>10 ml</li>
          </ul>
          <Link to="/catalog" className="film-btn">Lihat katalog</Link>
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
      <section className="pd" ref={popularRef} hidden={loadError}>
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
      <section className="home-new-section" hidden={loadError} style={{
        padding: '64px 32px',
        background: 'var(--bg-secondary)',
        borderTop: '1px solid var(--border-default)'
      }} ref={newRef}>
        <div style={{ maxWidth: 1400, margin: '0 auto' }}>
          <div className="pd-head" style={{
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
          {AROMA_FAMILIES.map(({ label, desc }) => (
            <Link key={label} to={`/catalog?main_accords=${label}`} className="ai-item">
              <span className="ai-name">{label}</span>
              <span className="ai-desc">{desc}</span>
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
          <Link to="/chatbot" className="cb-btn">Tanya Mincy</Link>
        </div>
      </section>

    </div>
  )
}