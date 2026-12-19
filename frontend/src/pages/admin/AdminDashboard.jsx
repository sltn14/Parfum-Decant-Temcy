import { useState, useEffect } from 'react'
import { Package, ShoppingBag, TrendingUp, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import toast from 'react-hot-toast'

const formatRupiah = (num) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num)

const STATUS_CONFIG = {
  pending: { label: 'Menunggu bayar', color: 'var(--c-warn)' },
  paid: { label: 'Dibayar', color: 'var(--c-info)' },
  processing: { label: 'Diproses', color: 'var(--c-teal)' },
  shipped: { label: 'Dikirim', color: 'var(--c-cyan)' },
  delivered: { label: 'Selesai', color: 'var(--c-ok)' },
  cancelled: { label: 'Dibatalkan', color: 'var(--c-err)' }
}

// Counter animasi - tidak pakai IntersectionObserver
const Counter = ({ end, isRupiah = false, suffix = '', duration = 1200, animate }) => {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!animate) return
    if (end === 0) { setCount(0); return }

    let start = 0
    const step = end / (duration / 16)
    const timer = setInterval(() => {
      start += step
      if (start >= end) {
        setCount(end)
        clearInterval(timer)
      } else {
        setCount(Math.floor(start))
      }
    }, 16)
    return () => clearInterval(timer)
  }, [animate, end])

  if (isRupiah) return <span>{formatRupiah(count)}</span>
  return <span>{count.toLocaleString('id-ID')}{suffix}</span>
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [animated, setAnimated] = useState(false)

  useEffect(() => {
    fetchStats()
  }, [])

  // Trigger animasi setelah data loaded
  useEffect(() => {
    if (stats && !loading) {
      const timer = setTimeout(() => setAnimated(true), 100)
      return () => clearTimeout(timer)
    }
  }, [stats, loading])

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/dashboard')
      setStats(res.data)
    } catch {
      toast.error('Gagal memuat dashboard')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div style={{
        width: 40, height: 40, borderRadius: '50%',
        border: '2px solid var(--border-default)',
        borderTopColor: 'var(--accent-red)',
        animation: 'rotate-slow 0.8s linear infinite'
      }} />
    </div>
  )

  const statCards = [
    {
      label: 'Total produk',
      value: stats?.stats?.totalProducts || 0,
      icon: <Package size={20} />,
      color: 'var(--accent-red-text)',
      suffix: ' produk',
      onClick: () => navigate('/admin/products')
    },
    {
      label: 'Total pesanan',
      value: stats?.stats?.totalOrders || 0,
      icon: <ShoppingBag size={20} />,
      color: 'var(--c-warn)',
      suffix: ' order',
      onClick: () => navigate('/admin/orders')
    },
    {
      label: 'Total revenue',
      value: stats?.stats?.totalRevenue || 0,
      icon: <TrendingUp size={20} />,
      color: 'var(--c-ok)',
      isRupiah: true,
      onClick: () => navigate('/admin/sales-report')
    }
  ]

  return (
    <div>
      <style>{`
        .dash-header { margin-bottom: 36px; }
        .dash-label-tag {
          font-size: 0.62rem; font-weight: 800;
          letter-spacing: 0.22em; text-transform: uppercase;
          color: var(--accent-red-text); margin-bottom: 8px;
        }
        .dash-h1 {
          font-size: 1.8rem; font-weight: 900;
          letter-spacing: -0.02em; text-transform: uppercase;
          color: var(--text-primary); margin: 0;
        }
        .dash-stat-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-bottom: 36px;
        }
        .dash-bottom-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        @media (max-width: 768px) {
          .dash-header { margin-bottom: 20px !important; }
          .dash-h1 { font-size: 1.3rem !important; }
          .dash-stat-grid > :last-child:nth-child(odd) { grid-column: 1 / -1; }
          .dash-stat-grid > div { padding: 14px !important; }
          .dash-stat-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 10px !important;
            margin-bottom: 20px !important;
          }
          .dash-bottom-grid {
            grid-template-columns: 1fr !important;
            gap: 14px !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="dash-header">
        <div className="dash-label-tag">Overview</div>
        <h1 className="dash-h1">Dashboard</h1>
      </div>

      {/* Stat Cards */}
      <div className="dash-stat-grid">
        {statCards.map(({ label, value, icon, color, suffix, isRupiah, onClick }, i) => (
          <div key={label}
            onClick={onClick}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-lg)', padding: '20px 22px',
              cursor: 'pointer',
              opacity: animated ? 1 : 0,
              transform: animated ? 'translateY(0)' : 'translateY(20px)',
              transition: `opacity 0.5s ease ${i * 0.08}s, transform 0.5s ease ${i * 0.08}s, border-color 0.2s, box-shadow 0.2s`,
              position: 'relative', overflow: 'hidden'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = color + '40'
              e.currentTarget.style.transform = 'translateY(-3px)'
              e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.3)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'var(--border-default)'
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            {/* BG accent */}
            <div style={{
              position: 'absolute', top: -20, right: -20,
              width: 80, height: 80, borderRadius: '50%',
              background: color + '12', pointerEvents: 'none'
            }} />

            <div style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'flex-start', marginBottom: 16
            }}>
              <div style={{
                fontSize: '0.58rem', fontWeight: 800,
                letterSpacing: '0.01em', color: 'var(--text-muted)',
                textTransform: 'none'
              }}>{label}</div>
              <div style={{
                width: 36, height: 36, borderRadius: 'var(--radius-sm)',
                background: color + '15',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color, position: 'relative', zIndex: 1, flexShrink: 0
              }}>{icon}</div>
            </div>

            <div style={{
              fontSize: isRupiah ? '1.05rem' : '1.8rem',
              fontWeight: 900, letterSpacing: '-0.03em',
              color: 'var(--text-primary)', lineHeight: 1
            }}>
              <Counter
                end={value}
                isRupiah={isRupiah}
                suffix={!isRupiah ? suffix : ''}
                animate={animated}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="dash-bottom-grid">

        {/* Recent Orders */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)', padding: 24
        }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            alignItems: 'center', marginBottom: 20
          }}>
            <div style={{
              fontSize: '0.65rem', fontWeight: 800,
              letterSpacing: '0.01em', textTransform: 'none',
              color: 'var(--text-primary)'
            }}>Pesanan terbaru</div>
            <button onClick={() => navigate('/admin/orders')}
              style={{
                display: 'flex', alignItems: 'center', gap: 4,
                fontSize: '0.62rem', fontWeight: 800,
                letterSpacing: '0.01em', textTransform: 'none',
                color: 'var(--accent-red-text)', cursor: 'pointer',
                background: 'none', border: 'none'
              }}>
              LIHAT SEMUA <ArrowRight size={11} />
            </button>
          </div>

          {!stats?.recentOrders?.length ? (
            <div style={{
              textAlign: 'center', padding: '32px 0',
              color: 'var(--text-muted)', fontSize: '0.82rem'
            }}>
              Belum ada pesanan
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {stats.recentOrders.map((order, i) => {
                const status = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
                return (
                  <div key={order.order_id}
                    onClick={() => navigate('/admin/orders')}
                    style={{
                      display: 'flex', justifyContent: 'space-between',
                      alignItems: 'center', padding: '12px 0',
                      borderBottom: i < stats.recentOrders.length - 1 ? '1px solid var(--border-default)' : 'none',
                      cursor: 'pointer', transition: 'opacity 0.15s ease'
                    }}
                    onMouseEnter={e => e.currentTarget.style.opacity = '0.7'}
                    onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', marginBottom: 3 }}>
                        {order.order_code}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                        {order.user?.full_name} · {new Date(order.createdAt).toLocaleDateString('id-ID', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 800, fontSize: '0.85rem', marginBottom: 4 }}>
                        {formatRupiah(order.total_price)}
                      </div>
                      <span style={{
                        fontSize: '0.58rem', fontWeight: 800, letterSpacing: '0.01em',
                        color: status.color, background: status.color + '15',
                        padding: '2px 8px', borderRadius: 'var(--radius-xs)'
                      }}>{status.label}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Orders by Status */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)', padding: 24
        }}>
          <div style={{
            fontSize: '0.65rem', fontWeight: 800,
            letterSpacing: '0.01em', textTransform: 'none',
            color: 'var(--text-primary)', marginBottom: 20
          }}>Status pesanan</div>

          {!stats?.ordersByStatus?.length ? (
            <div style={{
              textAlign: 'center', padding: '32px 0',
              color: 'var(--text-muted)', fontSize: '0.82rem'
            }}>
              Belum ada data
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {stats.ordersByStatus.map(({ status, count }) => {
                const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending
                const total = stats.ordersByStatus.reduce((sum, s) => sum + parseInt(s.count), 0)
                const pct = total > 0 ? Math.round((parseInt(count) / total) * 100) : 0
                return (
                  <div key={status}>
                    <div style={{
                      display: 'flex', justifyContent: 'space-between',
                      marginBottom: 7, fontSize: '0.78rem'
                    }}>
                      <span style={{ color: config.color, fontWeight: 700, letterSpacing: '0.04em' }}>
                        {config.label}
                      </span>
                      <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                        {count} <span style={{ opacity: 0.5 }}>({pct}%)</span>
                      </span>
                    </div>
                    <div style={{
                      height: 5, background: 'var(--bg-elevated)',
                      borderRadius: 3, overflow: 'hidden'
                    }}>
                      <div style={{
                        width: animated ? `${pct}%` : '0%',
                        height: '100%',
                        background: config.color,
                        borderRadius: 3,
                        transition: 'width 800ms cubic-bezier(0.4,0,0.2,1) 300ms'
                      }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}