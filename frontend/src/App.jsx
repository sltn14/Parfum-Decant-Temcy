import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import AppToaster from './components/common/AppToaster'
import ModalBehavior from './components/common/ModalBehavior'
import CapsLockHint from './components/common/CapsLockHint'
import ErrorBoundary from './components/common/ErrorBoundary'
import PageTitle from './components/common/PageTitle'
import PrivacyPage from './pages/legal/PrivacyPage'
import TermsPage from './pages/legal/TermsPage'
import useAuthStore from './store/authStore'
import { MOBILE_APP_ENABLED } from './config/mobileApp'

// Auth Pages
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import GoogleCallbackPage from './pages/auth/GoogleCallbackPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'

// Customer Pages
import HomePage from './pages/customer/HomePage'
import CatalogPage from './pages/customer/CatalogPage'
import ProductDetailPage from './pages/customer/ProductDetailPage'
import CartPage from './pages/customer/CartPage'
import CheckoutPage from './pages/customer/CheckoutPage'
import OrdersPage from './pages/customer/OrdersPage'
import OrderDetailPage from './pages/customer/OrderDetailPage'
import ProfilePage from './pages/customer/ProfilePage'
import ChatbotPage from './pages/customer/ChatbotPage'
import SuccessPage from './pages/customer/SuccessPage'
import FavoritePage from './pages/customer/FavoritePage'

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminProducts from './pages/admin/AdminProducts'
import AdminOrders from './pages/admin/AdminOrders'
import AdminSalesReport from './pages/admin/AdminSalesReport'
import AdminReviews from './pages/admin/AdminReviews'
import AdminVouchers from './pages/admin/AdminVouchers'
import AdminInventory from './pages/admin/AdminInventory'
import AdminAIInsight from './pages/admin/AdminAIInsight'
import AdminStores from './pages/admin/AdminStores'
import AdminCouriers from './pages/admin/AdminCouriers'

// SysAdmin Pages
import SysAdminDashboard from './pages/sysadmin/SysAdminDashboard'
import SysAdminUsers from './pages/sysadmin/SysAdminUsers'
import SysAdminConfig from './pages/sysadmin/SysAdminConfig'
import SysAdminMonitoring from './pages/sysadmin/SysAdminMonitoring'

// Layouts
import CustomerLayout from './components/layout/CustomerLayout'
import AdminLayout from './components/layout/AdminLayout'
import SysAdminLayout from './components/layout/SysAdminLayout'

// Not Found
import NotFoundPage from './pages/NotFoundPage'

// Dimuat terpisah: jarang dibuka dan membawa pembuat kode QR
const AppPage = lazy(() => import('./pages/customer/AppPage'))

// Route Guards
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore()
  return isAuthenticated ? children : <Navigate to="/login" />
}

const AdminRoute = ({ children }) => {
  const { user, isAuthenticated } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" />
  if (user?.role !== 'admin') return <Navigate to="/" />
  return children
}

const SysAdminRoute = ({ children }) => {
  const { user, isAuthenticated } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" />
  if (user?.role !== 'sysadmin') return <Navigate to="/" />
  return children
}

const CustomerOnlyRoute = ({ children }) => {
  const { user, isAuthenticated } = useAuthStore()
  if (isAuthenticated && user?.role === 'admin') return <Navigate to="/admin" replace />
  if (isAuthenticated && user?.role === 'sysadmin') return <Navigate to="/sysadmin" replace />
  return children
}

// Boundary dipasang di sini agar crash satu halaman tidak mematikan seluruh aplikasi
function RouteBoundary({ children }) {
  const { pathname } = useLocation()
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>
}

function App() {
  return (
    <>
    <PageTitle />
    <AppToaster />
    <ModalBehavior />
    <CapsLockHint />
    <RouteBoundary>
    <Routes>
      {/* Auth */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />

      {/* Customer */}
      <Route path="/" element={<CustomerLayout />}>
        {/* Halaman hukum: terbuka untuk semua pengunjung */}
        <Route path="terms" element={<TermsPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        {MOBILE_APP_ENABLED && <Route path="aplikasi" element={<Suspense fallback={null}><AppPage /></Suspense>} />}
        <Route index element={<CustomerOnlyRoute><HomePage /></CustomerOnlyRoute>} />
        <Route path="catalog" element={<CustomerOnlyRoute><CatalogPage /></CustomerOnlyRoute>} />
        <Route path="product/:id" element={<CustomerOnlyRoute><ProductDetailPage /></CustomerOnlyRoute>} />
        <Route path="chatbot" element={<ProtectedRoute><CustomerOnlyRoute><ChatbotPage /></CustomerOnlyRoute></ProtectedRoute>} />
        <Route path="cart" element={<ProtectedRoute><CustomerOnlyRoute><CartPage /></CustomerOnlyRoute></ProtectedRoute>} />
        <Route path="checkout" element={<ProtectedRoute><CustomerOnlyRoute><CheckoutPage /></CustomerOnlyRoute></ProtectedRoute>} />
        <Route path="orders" element={<ProtectedRoute><CustomerOnlyRoute><OrdersPage /></CustomerOnlyRoute></ProtectedRoute>} />
        <Route path="orders/:id" element={<ProtectedRoute><CustomerOnlyRoute><OrderDetailPage /></CustomerOnlyRoute></ProtectedRoute>} />
        <Route path="profile" element={<ProtectedRoute><CustomerOnlyRoute><ProfilePage /></CustomerOnlyRoute></ProtectedRoute>} />
        <Route path="success" element={<ProtectedRoute><CustomerOnlyRoute><SuccessPage /></CustomerOnlyRoute></ProtectedRoute>} />
        <Route path="favorites" element={<ProtectedRoute><CustomerOnlyRoute><FavoritePage /></CustomerOnlyRoute></ProtectedRoute>} />
        <Route path="addresses" element={<Navigate to="/profile?tab=address" replace />} />
      </Route>

      {/* Admin Toko */}
      <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="vouchers" element={<AdminVouchers />} />
        <Route path="sales-report" element={<AdminSalesReport />} />
        <Route path="inventory" element={<AdminInventory />} />
        <Route path="ai-insight" element={<AdminAIInsight />} />
        <Route path="stores" element={<AdminStores />} />
        <Route path="couriers" element={<AdminCouriers />} />
      </Route>

      {/* Administrator Sistem */}
      <Route path="/sysadmin" element={<SysAdminRoute><SysAdminLayout /></SysAdminRoute>}>
        <Route index element={<SysAdminDashboard />} />
        <Route path="users" element={<SysAdminUsers />} />
        <Route path="config" element={<SysAdminConfig />} />
        <Route path="monitoring" element={<SysAdminMonitoring />} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </RouteBoundary>
    </>
  )
}

export default App