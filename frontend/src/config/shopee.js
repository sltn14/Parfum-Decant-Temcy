// Tombol "Beli di Shopee" di halaman produk. Diatur lewat VITE_SHOPEE_MODE saat build:
//   off  : tidak tampil (bawaan)
//   both : tampil di bawah tombol keranjang
//   only : menggantikan tombol keranjang (website menjadi katalog)
const mode = import.meta.env.VITE_SHOPEE_MODE
export const SHOPEE_MODE = ['both', 'only'].includes(mode) ? mode : 'off'
export const SHOPEE_ENABLED = SHOPEE_MODE !== 'off'
