import { useState, useRef } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { useResponsiveTables, RESPONSIVE_TABLE_CSS } from './responsiveTables'
import { Toaster } from 'react-hot-toast'
import { LayoutDashboard, Package, ShoppingBag, BarChart2, Star, Tag, Lightbulb, Archive, MapPin, Truck, LogOut, Menu, X } from 'lucide-react'
import useAuthStore from '../../store/authStore'
import api from '../../api/axios'
import ThemeToggle from '../common/ThemeToggle'
import { ConsoleBrand, ConsoleNav } from './ConsoleNav'

const navGroups = [
  { title: 'Ringkasan', items: [
    { to: '/admin', icon: <LayoutDashboard size={16} />, label: 'Dashboard', exact: true },
  ] },
  { title: 'Katalog', items: [
    { to: '/admin/products', icon: <Package size={16} />, label: 'Produk' },
    { to: '/admin/inventory', icon: <Archive size={16} />, label: 'Inventaris' },
  ] },
  { title: 'Penjualan', items: [
    { to: '/admin/orders', icon: <ShoppingBag size={16} />, label: 'Pesanan' },
    { to: '/admin/vouchers', icon: <Tag size={16} />, label: 'Voucher' },
    { to: '/admin/reviews', icon: <Star size={16} />, label: 'Ulasan' },
  ] },
  { title: 'Operasional', items: [
    { to: '/admin/stores', icon: <MapPin size={16} />, label: 'Cabang toko' },
    { to: '/admin/couriers', icon: <Truck size={16} />, label: 'Kurir' },
  ] },
  { title: 'Analisis', items: [
    { to: '/admin/sales-report', icon: <BarChart2 size={16} />, label: 'Laporan' },
    { to: '/admin/ai-insight', icon: <Lightbulb size={16} />, label: 'Insight penjualan' },
  ] },
]

export default function AdminLayout() {
  const location = useLocation()
  const { user, clearAuth } = useAuthStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const mainRef = useRef(null)
  useResponsiveTables(mainRef)

  const isActive = (to, exact = false) => {
    if (exact) return location.pathname === to
    return location.pathname.startsWith(to)
  }

  const handleLogout = async () => {
    sessionStorage.setItem('logging-out', 'true')
    clearAuth()
    try { await api.post('/auth/logout') } catch {}
    sessionStorage.removeItem('logging-out')
    window.location.href = '/'
  }

  const getInitials = (name) => {
    if (!name) return 'A'
    const parts = name.trim().split(' ')
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase()
  }

  const SidebarContent = () => (
    <>
      <ConsoleBrand role="Admin toko" onNavigate={() => setSidebarOpen(false)} />
      <ConsoleNav groups={navGroups} isActive={isActive} onNavigate={() => setSidebarOpen(false)} />

      {/* User Info + Logout */}
      <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-default)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg, var(--accent-red), #A2120E)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.68rem', fontWeight: 800, color: 'white'
          }}>
            {getInitials(user?.full_name)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.full_name}
            </div>
            <div style={{ fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent-red)' }}>
              Admin toko
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          <ThemeToggle size={34} />
        </div>
        <button onClick={handleLogout}
          style={{
            width: '100%', padding: '9px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)',
            borderRadius: 'var(--radius-sm)', color: '#ef4444', fontWeight: 800,
            fontSize: '0.65rem', letterSpacing: '0.12em', textTransform: 'uppercase',
            cursor: 'pointer', transition: 'all 0.2s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = 'white' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.06)'; e.currentTarget.style.color = '#ef4444' }}>
          <LogOut size={13} /> KELUAR
        </button>
      </div>
    </>
  )

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <style>{`
        @media (max-width: 768px) {
          .admin-sidebar-desktop { display: none !important; }
          .admin-topbar { display: flex !important; }
          .admin-main { margin-left: 0 !important; padding: 68px 12px 24px !important; min-width: 0 !important; }
        }
        ${RESPONSIVE_TABLE_CSS}
        @media (min-width: 769px) {
          .admin-sidebar-mobile-overlay { display: none !important; }
          .admin-sidebar-mobile-drawer { display: none !important; }
          .admin-topbar { display: none !important; }
        }
      `}</style>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: 'var(--bg-card)', color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
            fontWeight: 600, borderRadius: '8px'
          },
          success: { iconTheme: { primary: '#22c55e', secondary: 'white' } },
          error: { iconTheme: { primary: '#ef4444', secondary: 'white' } }
        }}
      />

      {/* Desktop Sidebar */}
      <aside className="admin-sidebar-desktop" style={{ '--cn-accent': 'var(--accent-red)',
        width: 240, flexShrink: 0,
        background: 'var(--bg-card)',
        borderRight: '1px solid var(--border-default)',
        display: 'flex', flexDirection: 'column',
        position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 50
      }}>
        <SidebarContent />
      </aside>

      {/* Mobile Topbar */}
      <div className="admin-topbar" style={{
        display: 'none',
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 60,
        height: 56, background: 'var(--bg-card)',
        borderBottom: '1px solid var(--border-default)',
        alignItems: 'center', padding: '0 16px', gap: 12
      }}>
        <button onClick={() => setSidebarOpen(p => !p)} style={{
          width: 36, height: 36, borderRadius: 8,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: sidebarOpen ? 'rgba(240,46,41,0.1)' : 'transparent',
          border: 'none', cursor: 'pointer',
          color: sidebarOpen ? 'var(--accent-red)' : 'var(--text-muted)'
        }}>
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <div style={{ fontWeight: 900, fontSize: '0.78rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          <span style={{ color: 'var(--text-primary)' }}>DECANT </span>
          <span style={{ color: 'var(--accent-red)' }}>TEMCY</span>
        </div>
        <div style={{ fontSize: '0.58rem', fontWeight: 800, letterSpacing: '0.12em', color: 'var(--accent-red)', marginLeft: 4 }}>
          ADMIN
        </div>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div className="admin-sidebar-mobile-overlay" onClick={() => setSidebarOpen(false)} style={{
          position: 'fixed', inset: 0, zIndex: 55,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)'
        }} />
      )}

      {/* Mobile Drawer */}
      <aside className="admin-sidebar-mobile-drawer" style={{ '--cn-accent': 'var(--accent-red)',
        position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 56,
        width: 240,
        background: 'var(--bg-card)',
        borderRight: '1px solid var(--border-default)',
        display: 'flex', flexDirection: 'column',
        transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.3s cubic-bezier(0.4,0,0.2,1)'
      }}>
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <main ref={mainRef} className="admin-main rt-scope" style={{
        flex: 1, marginLeft: 240,
        padding: '36px 36px',
        minHeight: '100vh', overflowX: 'hidden'
      }}>
        <div className="cn-page" key={location.pathname}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}