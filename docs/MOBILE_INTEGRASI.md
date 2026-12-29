# Integrasi layanan mobile (Mobile Backend + ComVis)

Kode mobile ada di repo terpisah `viraanhh/decant-temcy-services` (private). Layanan ini opsional:
hanya jalan dengan `--profile mobile`, jadi deploy Website biasa tidak berubah.

## Yang sudah disiapkan di repo Website
- `POST /api/auth/google/mobile` (body `{ "idToken": "..." }`, balasan `{ token, user }`). Audience diatur lewat `GOOGLE_MOBILE_CLIENT_IDS`.
- `deploy/nginx.prod.conf.template`: `/mobile-api/` (awalan dihapus), `/mobile-api/api/internal/` diblokir (404), body 10 MB, timeout 130 dtk, `/downloads/` untuk APK.
- `docker-compose.prod.yml`: service `mobile-backend` (default + `cv`), `comvis` (hanya `cv`, internal), volume `mobile_uploads` dan `comvis_easyocr_models`.
- `deploy/mobile/mobile_app_role.sql`: role DB `mobile_app` dengan hak minimal.

## Urutan di VPS (setelah domain dan VPS ada)
1. **Secret baru.** Jangan pakai nilai yang pernah ditempel di chat.
   ```bash
   for k in SESSION_SECRET CV_API_KEY CV_RELOAD_TOKEN; do echo "$k=$(openssl rand -hex 32)"; done
   ```
   `CV_API_KEY` harus sama dengan `BE_API_KEY` milik ComVis. `CV_RELOAD_TOKEN` sama dengan `RELOAD_TOKEN`. Jangan sama dengan secret Website. `JWT_SECRET` tidak dipakai Mobile Backend.
2. **Clone repo mobile** (deploy key read-only dari Vira):
   ```bash
   git clone git@github.com:viraanhh/decant-temcy-services.git mobile-services
   ```
3. **Isi `.env`** dari `.env.example` masing-masing, lalu `chmod 600`:
   `mobile-services/backend/.env` dan `mobile-services/parfum-cv/.env`. Isi `CLIENT_URL=https://DOMAIN`, `DB_USER=mobile_app`, `DB_NAME` sama dengan Website, `DB_SSL=false` (jaringan privat).
4. **Role database** (setelah DB berisi skema):
   ```bash
   export MOBILE_DB_PASSWORD="$(openssl rand -hex 24)"   # tulis juga ke DB_PASSWORD di mobile-services/backend/.env
   docker compose -f docker-compose.prod.yml --env-file backend/.env exec -T -e MOBILE_DB_PASSWORD db \
     sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -v mobile_pw="$MOBILE_DB_PASSWORD"' \
     < deploy/mobile/mobile_app_role.sql
   ```
5. **Google Login:** di `backend/.env` Website isi `GOOGLE_MOBILE_CLIENT_IDS` dengan tiga Client ID dari Vira (Android, iOS, Web), dipisah koma. Restart `backend`.
6. **Build image, lalu unduh model EasyOCR sekali** (jaringan `cv` tertutup, jadi model harus ada di volume sebelum ComVis jalan):
   ```bash
   docker compose -f docker-compose.prod.yml --env-file backend/.env --profile mobile build mobile-backend comvis
   docker compose -f docker-compose.prod.yml --env-file backend/.env --profile mobile images     # catat nama image comvis
   docker volume ls                                                                              # catat nama volume ..._comvis_easyocr_models
   docker volume create NAMA_VOLUME            # bila belum ada
   docker run --rm --network bridge --user 1000 -v NAMA_VOLUME:/models/easyocr \
     -e EASYOCR_MODULE_PATH=/models/easyocr --entrypoint python NAMA_IMAGE_COMVIS \
     -c "import easyocr; easyocr.Reader(['en'], gpu=False)"
   docker run --rm --network none --user 1000 -v NAMA_VOLUME:/models/easyocr \
     -e EASYOCR_MODULE_PATH=/models/easyocr --entrypoint python NAMA_IMAGE_COMVIS \
     -c "import easyocr; easyocr.Reader(['en'], gpu=False, download_enabled=False); print('MODEL OK')"
   ```
   Harus muncul `MODEL OK`. Jangan hapus volume model saat redeploy.
7. **Jalankan:**
   ```bash
   mkdir -p downloads
   docker compose -f docker-compose.prod.yml --env-file backend/.env --profile mobile up -d
   ```

## Menerbitkan APK di website
1. Minta APK **release** yang sudah ditandatangani dari tim mobile. Kunci tanda tangannya harus selalu sama, kalau tidak pengguna harus menghapus aplikasi dulu sebelum memperbarui.
2. Salin APK ke server, lalu dari folder repo:
   ```bash
   bash scripts/publish_apk.sh ~/app-release.apk 1.0.0
   ```
   Skrip menyalin APK ke `downloads/` dan menulis `app.json` (versi, ukuran, tanggal, SHA-256) yang dibaca halaman `/aplikasi`.
3. Isi `VITE_MOBILE_APP=true` di `backend/.env`, lalu build ulang `web`. Cukup sekali; versi berikutnya hanya perlu langkah 2.

Biarkan `VITE_MOBILE_APP=false` selama sesi SUS.

## Chatbot Mincy dan pencarian web
Parfum yang tidak ada di data Mincy bisa dicari lewat Gemini dengan Google Search. Bawaannya nonaktif.
- Isi `GEMINI_API_KEY` (paket berbayar) dan `GEMINI_SEARCH=true` di `backend/.env`, lalu restart `backend`. Biaya per pencarian; batasnya `GEMINI_SEARCH_DAILY_LIMIT` dan `GEMINI_SEARCH_USER_LIMIT`.
- Google mewajibkan jawaban tampil bersama sumber dan saran pencariannya. Karena itu pencarian hanya jalan bila klien mengirim `supports_web: true`. Aplikasi mobile boleh mengirimnya setelah bisa menampilkan `web.sources` dan `web.search_html` dari balasan `/chatbot`.

## Uji (urut)
```bash
docker compose -f docker-compose.prod.yml --profile mobile ps        # mobile-backend dan comvis: healthy
curl -sS https://DOMAIN/mobile-api/health                            # 200
curl -sS -o /dev/null -w "%{http_code}\n" https://DOMAIN/mobile-api/api/internal/cv/products   # harus 404
curl -sS https://DOMAIN/mobile-api/api/products | head -c 300         # katalog
```
Lalu: gambar produk di `https://DOMAIN/uploads/...`, alamat dan favorit, login email dan Google, cart, shipping, checkout (sandbox), OCR dengan foto non-pribadi.
Port 8001 dan 5000 tidak boleh terbuka dari internet (`ss -tlnp` hanya menunjukkan 80/443 publik).

## Catatan
- Verifikasi ID token Google memakai endpoint `tokeninfo` Google (tanpa dependensi baru). Cukup untuk login saja; bila trafik naik, ganti ke `google-auth-library`.
- OAuth Google tetap status Testing sampai uji APK selesai, lalu diubah ke Production bersama Vira.
- Kapasitas 8 GB belum diuji bersama semua service. Pantau dengan `docker stats` saat uji OCR.
- Jangan commit `mobile-services/`, `.env`, atau APK (sudah di `.gitignore`).
