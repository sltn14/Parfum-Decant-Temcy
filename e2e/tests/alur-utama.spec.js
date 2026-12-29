const { test, expect } = require('@playwright/test')

const SANDI = 'Sandi-e2e-12345'

const masuk = async (page, email, sandi) => {
  await page.goto('/login')
  await page.locator('input[name=email]').fill(email)
  await page.locator('input[name=password]').fill(sandi)
  await page.locator('button[type=submit]').click()
  await expect(page).not.toHaveURL(/\/login/)
}

test.beforeEach(async ({ page }) => {
  // Popup pembayaran Midtrans ada di luar cakupan tes ini
  await page.route(/midtrans\.com/, route => route.abort())
})

test('pengunjung bisa mencari di katalog dan membuka detail produk', async ({ page }) => {
  await page.goto('/catalog')
  const kartu = page.locator('a[href^="/product/"]')
  await expect(kartu.first()).toBeVisible()

  await page.getByPlaceholder('Cari parfum, brand, aroma...').fill('zzz-tidak-ada')
  await expect(page.getByText('Produk tidak ditemukan')).toBeVisible()
  await page.getByRole('button', { name: 'Reset Filter' }).click()

  await kartu.first().click()
  await expect(page).toHaveURL(/\/product\/\d+/)
  await expect(page.getByRole('button', { name: /tambah ke keranjang/i })).toBeVisible()
})

test('filter harga katalog: rentang salah ditolak, rentang benar menyaring, reset mengembalikan', async ({ page }) => {
  await page.goto('/catalog')
  const jumlah = page.getByRole('status').filter({ hasText: 'produk' })
  await expect(jumlah).toHaveText(/[1-9]\d* produk/)
  const semua = await jumlah.textContent()

  await page.getByRole('button', { name: /^Harga/ }).click()
  await page.getByLabel('Minimum (Rp)').fill('20000')
  await page.getByLabel('Maksimum (Rp)').fill('1000')
  await page.getByRole('button', { name: 'Terapkan' }).click()
  await expect(page.getByText('Harga minimum tidak boleh melebihi maksimum')).toBeVisible()

  await page.getByLabel('Minimum (Rp)').fill('')
  await page.getByLabel('Maksimum (Rp)').fill('1')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Produk tidak ditemukan')).toBeVisible()

  await page.getByRole('button', { name: 'Reset Filter' }).click()
  await expect(jumlah).toHaveText(semua)
})

test('pelanggan baru: daftar, masuk, keranjang, checkout ambil di toko', async ({ page }) => {
  const email = `e2e_${Date.now()}_${Math.floor(Math.random() * 1e6)}@e2e.test`

  await page.goto('/register')
  await page.locator('input[name=full_name]').fill('Pelanggan E2E')
  await page.locator('input[name=email]').fill(email)
  await page.locator('input[name=phone]').fill('081234567890')
  await page.locator('input[name=password]').fill(SANDI)
  await page.getByRole('button', { name: 'Lanjut' }).click()
  await page.getByRole('button', { name: /daftar sekarang/i }).click()
  await expect(page).toHaveURL(/\/login/)

  await masuk(page, email, SANDI)

  await page.goto('/catalog')
  await page.locator('a[href^="/product/"]').first().click()
  await page.getByRole('button', { name: /^10ml/ }).click()
  await page.getByRole('button', { name: /tambah ke keranjang/i }).click()
  await expect(page.getByText('Berhasil ditambahkan ke keranjang!')).toBeVisible()

  await page.goto('/cart')
  await page.locator('.cart-checkout-btn').click()
  await page.getByRole('button', { name: /pickup/i }).click()
  await expect(page.getByText('PILIH STORE PICKUP')).toBeVisible()
  await page.getByRole('button', { name: 'BUAT PESANAN' }).click()

  await expect(page).toHaveURL(/\/success\?order_id=\d+/)
  await expect(page.getByText(/^TM-\d{8}-\d+$/)).toBeVisible()

  await page.goto('/orders')
  await expect(page.locator('.orders-card-code').first()).toHaveText(/^TM-/)
})

test('halaman admin tidak terbuka untuk pengunjung', async ({ page }) => {
  await page.goto('/admin/sales-report')
  await expect(page).toHaveURL(/\/login/)
})

test('Admin Toko: laporan penjualan dan ekspor Excel', async ({ page }) => {
  test.skip(!process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD, 'Isi E2E_ADMIN_EMAIL dan E2E_ADMIN_PASSWORD')
  await masuk(page, process.env.E2E_ADMIN_EMAIL, process.env.E2E_ADMIN_PASSWORD)
  await page.goto('/admin/sales-report')
  await expect(page.getByRole('heading', { name: 'Laporan penjualan' })).toBeVisible()
  const unduhan = page.waitForEvent('download')
  await page.getByRole('button', { name: /export excel/i }).click()
  expect((await unduhan).suggestedFilename()).toMatch(/\.xlsx$/)
})

test('Admin Toko: kotak foto di dialog produk membuka pemilih berkas', async ({ page }) => {
  test.skip(!process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD, 'Isi E2E_ADMIN_EMAIL dan E2E_ADMIN_PASSWORD')
  await masuk(page, process.env.E2E_ADMIN_EMAIL, process.env.E2E_ADMIN_PASSWORD)
  await page.goto('/admin/products')
  await page.getByRole('button', { name: /^edit$/i }).first().click()
  const pemilih = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: /foto/i }).click()
  await pemilih
})
