// Tes alur utama lewat browser. Lihat e2e/README.md.
const { defineConfig, devices } = require('@playwright/test')

const baseURL = process.env.E2E_BASE_URL || 'https://localhost:8443'
const host = new URL(baseURL).hostname
// Tes membuat akun dan pesanan sungguhan, jadi hanya boleh ke komputer sendiri kecuali diizinkan jelas
if (!/^(localhost|127\.0\.0\.1)$|\.test$/.test(host) && process.env.E2E_ALLOW_REMOTE !== 'true') {
  throw new Error(`E2E dibatalkan: ${host} bukan lingkungan lokal. Tes ini membuat akun dan pesanan.`)
}

module.exports = defineConfig({
  testDir: './tests',
  timeout: 45000,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL,
    ignoreHTTPSErrors: true,
    locale: 'id-ID',
    screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'ponsel', use: { ...devices['Pixel 7'] } }
  ]
})
