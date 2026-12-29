# Tes alur utama (Playwright)

Menguji lewat browser, ukuran desktop dan ponsel: katalog, daftar, masuk, keranjang, checkout ambil di toko,
penjagaan halaman admin, serta laporan penjualan dan ekspor Excel. Popup Midtrans tidak dibuka.

Tes membuat akun `e2e_*@e2e.test` dan pesanan sungguhan, jadi hanya jalan ke alamat lokal. Jangan arahkan ke
situs yang sedang dipakai responden.

```powershell
cd e2e
npm install
npx playwright install chromium
$env:E2E_ADMIN_EMAIL = "email-admin"
$env:E2E_ADMIN_PASSWORD = "kata-sandi-admin"
npm test
```

Alamat bawaan `https://localhost:8443`, ganti lewat `E2E_BASE_URL`. Tanpa akun admin, tes admin dilewati.
