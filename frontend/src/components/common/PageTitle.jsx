import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { MOBILE_APP_ENABLED } from '../../config/mobileApp'

// Judul tab per halaman: membantu pembaca layar, riwayat browser, dan tab yang banyak.
const TITLES = [
  [/^\/catalog/, 'Katalog parfum'],
  [/^\/product\//, 'Detail parfum'],
  [/^\/login/, 'Masuk'],
  [/^\/register/, 'Daftar'],
  [/^\/forgot-password/, 'Lupa password'],
  [/^\/reset-password/, 'Atur ulang password'],
  [/^\/terms/, 'Syarat dan ketentuan'],
  [/^\/privacy/, 'Kebijakan privasi'],
  [/^\/chatbot/, 'Konsultasi parfum'],
  ...(MOBILE_APP_ENABLED ? [[/^\/aplikasi/, 'Aplikasi Android']] : []),
  [/^\/cart/, 'Keranjang'],
  [/^\/checkout/, 'Checkout'],
  [/^\/orders\/./, 'Detail pesanan'],
  [/^\/orders/, 'Pesanan saya'],
  [/^\/success/, 'Pesanan dibuat'],
  [/^\/profile/, 'Profil'],
  [/^\/favorites/, 'Favorit'],
  [/^\/admin\/products/, 'Produk, Admin Toko'],
  [/^\/admin\/orders/, 'Pesanan, Admin Toko'],
  [/^\/admin\/reviews/, 'Ulasan, Admin Toko'],
  [/^\/admin\/vouchers/, 'Voucher, Admin Toko'],
  [/^\/admin\/sales-report/, 'Laporan penjualan, Admin Toko'],
  [/^\/admin\/inventory/, 'Inventaris, Admin Toko'],
  [/^\/admin\/ai-insight/, 'Insight, Admin Toko'],
  [/^\/admin\/stores/, 'Cabang toko, Admin Toko'],
  [/^\/admin\/couriers/, 'Kurir, Admin Toko'],
  [/^\/admin/, 'Dashboard, Admin Toko'],
  [/^\/sysadmin\/users/, 'Pengguna, Administrator Sistem'],
  [/^\/sysadmin\/config/, 'Konfigurasi, Administrator Sistem'],
  [/^\/sysadmin\/monitoring/, 'Monitoring, Administrator Sistem'],
  [/^\/sysadmin/, 'Dashboard, Administrator Sistem']
]
const HOME = 'Decant Temcy | Parfum decant original 1, 3, 5, 10 ml'

export default function PageTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    const found = TITLES.find(([re]) => re.test(pathname))
    document.title = pathname === '/' ? HOME : `${found ? found[1] : 'Halaman tidak ditemukan'} | Decant Temcy`
  }, [pathname])
  return null
}
