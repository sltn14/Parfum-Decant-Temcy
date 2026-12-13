import { Outlet, useLocation } from 'react-router-dom'
import Navbar from '../common/Navbar'
import Footer from '../common/Footer'
import ChatFab from '../common/ChatFab'
import AnimatedBackground from '../common/AnimatedBackground'

const CustomerLayout = () => {
  const { pathname } = useLocation()
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <AnimatedBackground />
      <div style={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Navbar />
        <main style={{ flex: 1 }}>
          <div className="cn-page" key={pathname}>
            <Outlet />
          </div>
        </main>
        <Footer />
      </div>
      <ChatFab />
    </div>
  )
}

export default CustomerLayout