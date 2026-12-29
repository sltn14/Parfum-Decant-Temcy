// Aplikasi Android dari website (bukan Play Store). Selama VITE_MOBILE_APP bukan "true", halaman,
// banner, dan tautannya tidak muncul. Rincian versi dibaca dari /downloads/app.json,
// yang dibuat scripts/publish_apk.sh di server dari berkas APK sebenarnya.
export const MOBILE_APP_ENABLED = import.meta.env.VITE_MOBILE_APP === 'true'
export const APP_PATH = '/aplikasi'

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent
export const isAndroid = /android/i.test(ua)
// iPad baru mengaku sebagai Mac, dibedakan dari layar sentuhnya
export const isIOS = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

export async function fetchAppInfo() {
  const res = await fetch('/downloads/app.json', { cache: 'no-store' })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  if (!(res.headers.get('content-type') || '').includes('json')) return null
  const info = await res.json()
  return /^[\w.-]+\.apk$/.test(info?.file || '') ? info : null
}
