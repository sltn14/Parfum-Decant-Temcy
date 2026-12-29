import { useCallback, useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Download } from 'lucide-react'
import LoadError from '../../components/common/LoadError'
import { ContactLinks } from '../legal/LegalLayout'
import { APP_PATH, fetchAppInfo, isAndroid, isIOS } from '../../config/mobileApp'

const formatSize = (bytes) => `${(bytes / 1048576).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`
const formatDate = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

const AndroidSteps = () => (
  <ol className="app-steps">
    <li><strong>Tekan Unduh aplikasi.</strong> Bila browser bertanya soal jenis berkas, pilih tetap unduh.</li>
    <li><strong>Buka berkasnya</strong> dari notifikasi unduhan atau aplikasi File.</li>
    <li><strong>Beri izin sekali.</strong> Android meminta izin memasang aplikasi dari browser. Buka Setelan dari pesan itu, aktifkan izinnya, lalu kembali.</li>
    <li><strong>Tekan Instal.</strong> Setelah selesai, izin tadi boleh dimatikan lagi.</li>
  </ol>
)

const IosSteps = () => (
  <ol className="app-steps">
    <li>Buka situs ini di <strong>Safari</strong>.</li>
    <li>Tekan tombol <strong>Bagikan</strong>.</li>
    <li>Pilih <strong>Tambah ke Layar Utama</strong>, lalu tekan <strong>Tambah</strong>.</li>
  </ol>
)

// Halaman unduh aplikasi Android. Pemilik ponsel melihat langkah untuk perangkatnya lebih dulu.
export default function AppPage() {
  const [info, setInfo] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | empty | error

  const load = useCallback(() => {
    setState('loading')
    fetchAppInfo()
      .then(data => { setInfo(data); setState(data ? 'ready' : 'empty') })
      .catch(() => setState('error'))
  }, [])
  useEffect(() => { load() }, [load])

  const iphone = (
    <section>
      <h2>Untuk iPhone dan iPad</h2>
      <p>Taruh situs ini di layar utama supaya terbuka seperti aplikasi.</p>
      <IosSteps />
    </section>
  )

  return (
    <article className="app-page">
      <div className="app-main">
        <h1>Aplikasi Decant Temcy</h1>
        <p className="app-lead">{isIOS
          ? 'Aplikasi khusus baru tersedia untuk Android. Di iPhone, situs ini bisa ditaruh di layar utama.'
          : 'Aplikasi Android ini diunduh langsung dari situs, bukan dari Play Store. Masuk dengan akun yang sama seperti di situs.'}</p>

        {isIOS && iphone}

        {!isIOS && <section aria-label="Unduh" aria-busy={state === 'loading'} className="app-get">
          {state === 'loading' && <p role="status" className="app-note">Memeriksa versi terbaru...</p>}
          {state === 'error' && <LoadError what="info aplikasi" onRetry={load} />}
          {state === 'empty' && <p role="status" className="app-note">Aplikasi belum tersedia untuk diunduh. Sementara ini, semua fitur belanja bisa dipakai lewat situs.</p>}
          {state === 'ready' && (
            <>
              <a className="app-download" href={`/downloads/${info.file}`} download>
                <Download size={18} aria-hidden="true" /> Unduh aplikasi
              </a>
              <p className="app-note">
                Versi {info.version}, {formatSize(info.size)}, diperbarui {formatDate(info.updated)}.
              </p>
            </>
          )}
        </section>}

        {!isIOS && state === 'ready' && (
          <>
            <section>
              <h2>Cara memasang di Android</h2>
              <AndroidSteps />
            </section>
            <section>
              <h2>Kalau muncul peringatan</h2>
              <p>Android menampilkan peringatan untuk aplikasi dari luar Play Store. Pastikan berkasnya diunduh dari halaman ini, bukan dari kiriman orang lain.</p>
              <details>
                <summary>Cocokkan sidik berkas (SHA-256)</summary>
                <code>{info.sha256}</code>
              </details>
            </section>
          </>
        )}

        {!isIOS && iphone}

        <section>
          <h2>Butuh bantuan?</h2>
          <ContactLinks />
        </section>
      </div>

      {!isAndroid && !isIOS && state === 'ready' && (
        <aside className="app-qr" aria-label="Buka di ponsel">
          <QRCodeSVG value={`${window.location.origin}${APP_PATH}`} size={200} marginSize={3}
            title="Kode QR menuju halaman unduh aplikasi" />
          <p>Pindai dengan kamera ponsel Android untuk membuka halaman ini.</p>
        </aside>
      )}
    </article>
  )
}
