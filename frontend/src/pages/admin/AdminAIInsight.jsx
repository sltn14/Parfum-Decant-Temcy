import { useState, useEffect } from 'react'
import { Lightbulb, TrendingUp, Package, Users, ShoppingBag, RefreshCw } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

const formatRupiah = (num) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num)

export default function AdminAIInsight() {
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [stats, setStats] = useState(null)
  const [insight, setInsight] = useState(null)
  const [lastGenerated, setLastGenerated] = useState(null)

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      // Produk terlaris dihitung dari 30 hari terakhir (bukan seluruh riwayat)
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 30)
      const fmt = (d) => d.toISOString().slice(0, 10)
      const [dashRes, reportRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get(`/admin/sales-report?start_date=${fmt(start)}&end_date=${fmt(end)}`)
      ])
      setStats({ dashboard: dashRes.data, report: reportRes.data })
    } catch {
      toast.error('Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }

  // Analisis dihitung langsung dari data penjualan (tanpa layanan AI luar, tanpa token):
  // tren 7 hari terakhir vs 7 hari sebelumnya, produk dan merek terlaris, pelanggan berulang, status pesanan.
  // Keluarannya memakai 4 judul yang sama agar tetap terbaca oleh parseInsight di bawah.
  const buildInsight = ({ dashboard, report }) => {
    const orders = Array.isArray(report?.orders) ? report.orders : []
    const DAY = 24 * 60 * 60 * 1000
    const now = Date.now()
    const between = (o, fromDays, toDays) => {
      const t = new Date(o.createdAt).getTime()
      return t >= now - fromDays * DAY && t < now - toDays * DAY
    }
    const sumPrice = (list) => list.reduce((sum, o) => sum + Number(o.total_price || 0), 0)
    const pct = (now_, before) => (before > 0 ? Math.round(((now_ - before) / before) * 100) : null)
    const signed = (n) => `${n > 0 ? '+' : ''}${n}%`

    const n30 = orders.length
    const rev30 = sumPrice(orders)
    const aov = n30 > 0 ? Math.floor(rev30 / n30) : 0

    const last7 = orders.filter(o => between(o, 7, 0))
    const prev7 = orders.filter(o => between(o, 14, 7))
    const revLast7 = sumPrice(last7)
    const revPrev7 = sumPrice(prev7)
    const hasTrend = prev7.length >= 3
    const trendRev = hasTrend ? pct(revLast7, revPrev7) : null
    const trendQty = hasTrend ? pct(last7.length, prev7.length) : null

    // Produk dan merek
    const byProduct = {}
    const byBrand = {}
    orders.forEach(o => (o.items || []).forEach(it => {
      const key = `${it.brand || ''} ${it.product_name || ''}`.trim() || 'Produk tanpa nama'
      const qty = Number(it.quantity || 0)
      const rev = Number(it.price || 0) * qty
      byProduct[key] = byProduct[key] || { name: key, qty: 0, revenue: 0 }
      byProduct[key].qty += qty
      byProduct[key].revenue += rev
      if (it.brand) {
        byBrand[it.brand] = byBrand[it.brand] || { name: it.brand, qty: 0 }
        byBrand[it.brand].qty += qty
      }
    }))
    const topProducts = Object.values(byProduct).sort((a, b) => b.revenue - a.revenue).slice(0, 3)
    const topBrand = Object.values(byBrand).sort((a, b) => b.qty - a.qty)[0]
    const topShare = rev30 > 0 && topProducts[0] ? Math.round((topProducts[0].revenue / rev30) * 100) : 0

    // Pelanggan berulang (30 hari terakhir)
    const perUser = {}
    orders.forEach(o => { if (o.user_id != null) perUser[o.user_id] = (perUser[o.user_id] || 0) + 1 })
    const buyers = Object.keys(perUser).length
    const repeatBuyers = Object.values(perUser).filter(c => c >= 2).length
    const repeatRate = buyers > 0 ? Math.round((repeatBuyers / buyers) * 100) : 0

    // Status semua pesanan (dari dashboard)
    const totalOrders = dashboard?.stats?.totalOrders || 0
    const totalRevenue = dashboard?.stats?.totalRevenue || 0
    const byStatus = dashboard?.ordersByStatus || []
    const countOf = (st) => Number(byStatus.find(x => x.status === st)?.count || 0)
    const cancelled = countOf('cancelled')
    const pending = countOf('pending')
    const cancelRate = totalOrders > 0 ? Math.round((cancelled / totalOrders) * 100) : 0

    const qtyText = trendQty === 0 ? 'jumlah pesanan tetap' : `jumlah pesanan ${trendQty > 0 ? 'naik' : 'turun'} ${Math.abs(trendQty || 0)}%`
    const trendText = (label, value) => (value === null ? '' : ` (${signed(value)} ${label} dibanding 7 hari sebelumnya)`)

    // ----- Ringkasan -----
    let ringkasan
    if (n30 === 0) {
      ringkasan = `Belum ada pesanan selesai dalam 30 hari terakhir. Secara keseluruhan tercatat ${totalOrders} pesanan dengan pendapatan selesai ${formatRupiah(totalRevenue)}.`
    } else {
      ringkasan = `Dalam 30 hari terakhir ada ${n30} pesanan selesai dengan pendapatan ${formatRupiah(rev30)}, rata-rata ${formatRupiah(aov)} per pesanan. Tujuh hari terakhir mencatat ${last7.length} pesanan senilai ${formatRupiah(revLast7)}${trendText('pendapatan', trendRev)}.`
    }

    // ----- Insight utama -----
    const insights = []
    if (topProducts.length) {
      insights.push(`Produk terlaris menurut pendapatan: ${topProducts.map((p, i) => `${i + 1}. ${p.name} (${p.qty} terjual, ${formatRupiah(p.revenue)})`).join('; ')}.`)
      if (topShare >= 40) insights.push(`Satu produk (${topProducts[0].name}) menyumbang ${topShare}% pendapatan 30 hari terakhir, jadi penjualan cukup bergantung pada satu produk.`)
    }
    if (topBrand) insights.push(`Merek yang paling banyak terjual adalah ${topBrand.name} (${topBrand.qty} unit).`)
    if (hasTrend) {
      if (trendRev <= -20) insights.push(`Pendapatan 7 hari terakhir turun ${Math.abs(trendRev)}% dan ${qtyText} dibanding 7 hari sebelumnya.`)
      else if (trendRev >= 20) insights.push(`Pendapatan 7 hari terakhir naik ${trendRev}% dan ${qtyText} dibanding 7 hari sebelumnya.`)
      else insights.push(`Pendapatan 7 hari terakhir relatif stabil (${signed(trendRev)}) dibanding 7 hari sebelumnya.`)
    }
    if (buyers > 0) insights.push(`${repeatBuyers} dari ${buyers} pelanggan (${repeatRate}%) membeli lebih dari sekali dalam 30 hari terakhir.`)
    if (!insights.length) insights.push('Belum cukup data penjualan untuk membuat insight.')

    // ----- Rekomendasi -----
    const actions = []
    if (pending > 0) actions.push(`Ada ${pending} pesanan menunggu pembayaran. Kirim pengingat kepada pelanggan yang sudah menunggu lebih dari 24 jam.`)
    if (topProducts.length) actions.push(`Pastikan stok ${topProducts.slice(0, 2).map(p => p.name).join(' dan ')} aman, karena keduanya paling banyak menghasilkan pendapatan.`)
    if (hasTrend && trendRev <= -20) actions.push('Pertimbangkan promo atau voucher singkat untuk mengangkat penjualan minggu ini.')
    if (topShare >= 40) actions.push('Dorong produk lain lewat rekomendasi atau paket, supaya penjualan tidak bertumpu pada satu produk.')
    if (buyers >= 5 && repeatRate < 20) actions.push('Beri voucher khusus pembeli yang sudah pernah bertransaksi untuk meningkatkan pembelian ulang.')
    if (!actions.length) actions.push('Pantau terus penjualan harian; belum ada tindakan khusus yang mendesak.')

    // ----- Peringatan -----
    const warnings = []
    if (n30 < 10) warnings.push(`Data 30 hari terakhir baru ${n30} pesanan, sehingga tren dan persentase di atas belum bisa dijadikan patokan yang kuat.`)
    else if (!hasTrend) warnings.push('Pesanan pada 7 hari sebelumnya terlalu sedikit untuk dijadikan pembanding tren.')
    if (cancelRate > 20) warnings.push(`Tingkat pembatalan ${cancelRate}% dari seluruh pesanan cukup tinggi dan perlu dicari penyebabnya.`)
    if (!warnings.length) warnings.push('Tidak ada hal yang perlu diwaspadai pada data saat ini.')

    const list = (items) => items.map(t => `- ${t}`).join('\n')
    return `**RINGKASAN PERFORMA**\n${ringkasan}\n\n**INSIGHT UTAMA**\n${list(insights)}\n\n**REKOMENDASI AKSI**\n${list(actions)}\n\n**PERINGATAN/PERHATIAN**\n${list(warnings)}`
  }

  const generateInsight = () => {
    if (!stats) return
    setGenerating(true)
    try {
      setInsight(buildInsight(stats))
      setLastGenerated(new Date())
      toast.success('Insight berhasil dibuat')
    } catch {
      toast.error('Gagal membuat insight')
    } finally {
      setGenerating(false)
    }
  }

  // Parse insight text jadi sections. Toleran terhadap format teks:
  // "**JUDUL**", "1. JUDUL", "## JUDUL", "**1. JUDUL** (keterangan)" dianggap judul yang sama.
  const INSIGHT_HEADINGS = ['RINGKASAN PERFORMA', 'INSIGHT UTAMA', 'REKOMENDASI AKSI', 'PERINGATAN/PERHATIAN']

  const parseInsight = (text) => {
    if (!text) return []
    const sections = []
    const rawPoints = []
    let current = null

    text.split('\n').forEach(line => {
      const trimmed = line.trim()
      if (!trimmed) return

      const plain = trimmed.replace(/\*\*/g, '').replace(/^#{1,6}\s*/, '').replace(/^\d+[.)]\s*/, '').trim()
      const heading = INSIGHT_HEADINGS.find(h => plain.toUpperCase().startsWith(h))
      const isBoldLine = trimmed.startsWith('**') && trimmed.endsWith('**')

      if (heading) {
        if (current) sections.push(current)
        current = { title: heading, points: [] }
        // teks di baris yang sama setelah judul (mis. "(2-3 kalimat): isi ringkasan")
        const rest = plain.slice(heading.length).replace(/^\s*(\([^)]*\))?\s*[:\-–]?\s*/, '')
        if (rest) current.points.push(rest)
      } else if (isBoldLine) {
        if (current) sections.push(current)
        current = { title: plain, points: [] }
      } else {
        const point = trimmed.replace(/^[•\-*]\s*/, '').replace(/\*\*/g, '')
        rawPoints.push(point)
        if (current) current.points.push(point)
      }
    })
    if (current) sections.push(current)
    // Format tidak dikenali sama sekali: tampilkan teksnya apa adanya, jangan kosong
    if (!sections.length && rawPoints.length) return [{ title: 'HASIL ANALISIS', points: rawPoints }]
    return sections
  }

  const sectionIcons = {
    'RINGKASAN PERFORMA': <TrendingUp size={16} />,
    'INSIGHT UTAMA': <Lightbulb size={16} />,
    'REKOMENDASI AKSI': <Package size={16} />,
    'PERINGATAN/PERHATIAN': <ShoppingBag size={16} />
  }

  const sectionColors = {
    'RINGKASAN PERFORMA': '#3b82f6',
    'INSIGHT UTAMA': '#F02E29',
    'REKOMENDASI AKSI': '#22c55e',
    'PERINGATAN/PERHATIAN': '#f59e0b'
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

  const sections = parseInsight(insight)

  return (
    <div>
      <style>{`
        .ai-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 36px; }
        .ai-h1 {
          font-weight: 900; font-size: 1.8rem;
          letter-spacing: -0.02em; text-transform: uppercase;
          color: var(--text-primary); margin: 0;
        }
        .ai-generate-btn {
          display: flex; align-items: center; gap: 8px;
          padding: 12px 22px;
          font-weight: 800; font-size: 0.72rem;
          letter-spacing: 0.12em; text-transform: uppercase;
          border-radius: var(--radius-sm); border: none;
          transition: all 0.3s ease;
        }
        .ai-stats-grid {
          display: grid; grid-template-columns: repeat(4, 1fr);
          gap: 14px; margin-bottom: 32px;
        }
        .ai-insight-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        @media (max-width: 768px) {
          .ai-header {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 16px !important;
            margin-bottom: 20px !important;
          }
          .ai-h1 { font-size: 1.3rem !important; }
          .ai-generate-btn { width: 100% !important; justify-content: center !important; }
          .ai-stats-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 10px !important;
          }
          .ai-insight-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="ai-header">
        <div>
          <div style={{
            fontSize: '0.62rem', fontWeight: 800,
            letterSpacing: '0.01em', textTransform: 'none',
            color: 'var(--accent-red-text)', marginBottom: 8
          }}>Analitik penjualan</div>
          <h1 className="ai-h1">Insight penjualan</h1>
          {lastGenerated && (
            <div style={{
              fontSize: '0.72rem', color: 'var(--text-muted)',
              fontWeight: 500, marginTop: 6
            }}>
              Terakhir diperbarui: {lastGenerated.toLocaleString('id-ID')}
            </div>
          )}
        </div>
        <button onClick={generateInsight} disabled={generating}
          className="ai-generate-btn"
          style={{
            background: generating ? 'var(--border-hover)' : 'var(--accent-red-solid)',
            color: 'white',
            cursor: generating ? 'not-allowed' : 'pointer',
            boxShadow: generating ? 'none' : '0 4px 14px rgba(240,46,41,0.3)',
          }}>
          {generating
            ? <><RefreshCw size={14} style={{ animation: 'rotate-slow 1s linear infinite' }} /> GENERATING...</>
            : <><Lightbulb size={14} /> GENERATE INSIGHT</>
          }
        </button>
      </div>

      {/* Stats summary cards */}
      <div className="ai-stats-grid">
        {[
          { label: 'Total revenue', value: formatRupiah(stats?.dashboard?.stats?.totalRevenue || 0), color: 'var(--c-ok)', icon: <TrendingUp size={18} /> },
          { label: 'Total pesanan', value: `${stats?.dashboard?.stats?.totalOrders || 0} order`, color: 'var(--c-info)', icon: <ShoppingBag size={18} /> },
          { label: 'Total user', value: `${stats?.dashboard?.stats?.totalUsers || 0} user`, color: 'var(--accent-red-text)', icon: <Users size={18} /> },
          { label: 'Total produk', value: `${stats?.dashboard?.stats?.totalProducts || 0} produk`, color: 'var(--c-warn)', icon: <Package size={18} /> }
        ].map(({ label, value, color, icon }) => (
          <div key={label} style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-lg)', padding: '18px 20px',
            position: 'relative', overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute', top: -16, right: -16,
              width: 64, height: 64, borderRadius: '50%',
              background: color + '12'
            }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div style={{
                fontSize: '0.58rem', fontWeight: 800,
                letterSpacing: '0.01em', color: 'var(--text-muted)', textTransform: 'none'
              }}>{label}</div>
              <div style={{
                width: 32, height: 32, borderRadius: 'var(--radius-sm)',
                background: color + '15', color,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, position: 'relative', zIndex: 1
              }}>{icon}</div>
            </div>
            <div style={{
              fontWeight: 900, fontSize: value.length > 12 ? '0.95rem' : '1.3rem',
              color: 'var(--text-primary)', letterSpacing: '-0.02em'
            }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Hasil insight */}
      {!insight ? (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px dashed var(--border-hover)',
          borderRadius: 'var(--radius-lg)', padding: '64px 32px',
          textAlign: 'center'
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: 'rgba(240,46,41,0.08)',
            border: '1px solid rgba(240,46,41,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 20px'
          }}>
            <Lightbulb size={28} style={{ color: 'var(--accent-red-text)' }} />
          </div>
          <h3 style={{
            fontWeight: 900, fontSize: '1rem',
            textTransform: 'none', letterSpacing: '-0.01em', marginBottom: 10
          }}>Belum ada insight</h3>
          <p style={{
            color: 'var(--text-muted)', fontSize: '0.85rem',
            lineHeight: 1.8, marginBottom: 28, fontWeight: 400, maxWidth: 400, margin: '0 auto 28px'
          }}>
            Klik tombol <strong>Generate Insight</strong> untuk mendapatkan analisis otomatis dari data penjualan 30 hari terakhir.
          </p>
          <button onClick={generateInsight} disabled={generating}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '12px 28px',
              background: 'var(--accent-red-solid)', color: 'white',
              fontWeight: 800, fontSize: '0.75rem',
              letterSpacing: '0.01em', textTransform: 'none',
              borderRadius: 'var(--radius-sm)', border: 'none', cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(240,46,41,0.3)'
            }}>
            <Lightbulb size={15} /> GENERATE INSIGHT SEKARANG
          </button>
        </div>
      ) : (
        <div className="ai-insight-grid">
          {sections.map((section, i) => {
            const color = sectionColors[section.title] || 'var(--accent-red)'
            const icon = sectionIcons[section.title] || <Lightbulb size={16} />
            return (
              <div key={i} style={{
                background: 'var(--bg-card)',
                border: `1px solid ${color}25`,
                borderRadius: 'var(--radius-lg)', padding: 24,
                animation: `fadeInUp 0.4s ease ${i * 0.1}s both`
              }}>
                {/* Section header */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  marginBottom: 16, paddingBottom: 12,
                  borderBottom: `1px solid ${color}20`
                }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 'var(--radius-sm)',
                    background: color + '15', color,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>{icon}</div>
                  <div style={{
                    fontSize: '0.68rem', fontWeight: 800,
                    letterSpacing: '0.01em', textTransform: 'none', color
                  }}>{section.title}</div>
                </div>

                {/* Points */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {section.points.map((point, j) => (
                    <div key={j} style={{
                      display: 'flex', gap: 10, alignItems: 'flex-start',
                      fontSize: '0.85rem', color: 'var(--text-secondary)',
                      lineHeight: 1.7, fontWeight: 400
                    }}>
                      {section.points.length > 1 && (
                        <div style={{
                          width: 5, height: 5, borderRadius: '50%',
                          background: color, flexShrink: 0, marginTop: 8
                        }} />
                      )}
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Refresh hint */}
      {insight && (
        <div style={{
          marginTop: 20, textAlign: 'center',
          fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500
        }}>
          Data insight berdasarkan kondisi saat ini. Klik <strong>Generate Insight</strong> untuk memperbarui.
        </div>
      )}
    </div>
  )
}