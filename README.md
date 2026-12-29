# Decant Temcy

Website marketplace parfum decant (modular monolithic). Dibuat untuk skripsi Teknik Komputer Undip:
evaluasi kinerja (Apache JMeter) dan usability (SUS).

## Komponen

| Bagian | Folder | Teknologi |
|---|---|---|
| Frontend | `frontend/` | React (Vite), disajikan Nginx |
| Backend API | `backend/` | Node.js 22, Express 5, Sequelize, Socket.io |
| Database | (container `db`) | PostgreSQL 18 |
| Chatbot rekomendasi | `chatbot-api/` | Python 3.11, FastAPI (rule-based + klasifikasi intent, bukan generative AI) |
| Konfigurasi deploy | `deploy/`, `docker-compose*.yml` | Docker Compose, Nginx |

Pembayaran memakai Midtrans (sandbox) dan ongkos kirim memakai RajaOngkir (Komerce).

## Menjalankan dengan Docker

1. Salin contoh env dan isi nilainya (jangan di-commit):

   ```bash
   cp backend/.env.example backend/.env
   ```

2. Siapkan skema database di `deploy/initdb/schema.sql`. Skrip di folder itu hanya berjalan saat volume database masih kosong.
3. Jalankan:

   ```bash
   docker compose --env-file backend/.env up -d --build
   ```

   `docker-compose.yml` adalah contoh dasar untuk pengembangan; sesuaikan port dan tambahkan service `chatbot` seperti di `docker-compose.prod.yml` bila ingin mencoba chatbot.

Semua perintah compose memakai `--env-file backend/.env`.

## Deploy ke server

Memakai `docker-compose.prod.yml` dan `deploy/nginx.prod.conf.template` (HTTPS Let's Encrypt, hanya port 80/443 terbuka):

```bash
# di backend/.env isi: DOMAIN, CLIENT_URL=https://DOMAIN, VITE_API_URL=https://DOMAIN/api (wajib berakhiran /api)
docker compose -f docker-compose.prod.yml --env-file backend/.env up -d --build
```

Sertifikat pertama diambil dengan certbot di host (`certbot certonly --standalone -d DOMAIN`) sebelum stack dijalankan.
Setelah stack jalan, lakukan sekali saja langkah berikut dari folder repo di server (ganti `DOMAIN` dan `EMAIL`).

1. Pindahkan perpanjangan sertifikat ke webroot, karena port 80 sekarang dipakai Nginx:

   ```bash
   sudo certbot certonly --webroot -w /var/www/certbot -d DOMAIN --force-renewal \
     --deploy-hook "docker compose -f $PWD/docker-compose.prod.yml --env-file $PWD/backend/.env exec -T web nginx -s reload"
   sudo certbot renew --dry-run
   ```

2. Buat akun Administrator Sistem pertama (kata sandi diketik, tidak masuk riwayat shell):

   ```bash
   read -rsp "Kata sandi sysadmin: " SYSADMIN_PASSWORD; export SYSADMIN_PASSWORD
   docker compose -f docker-compose.prod.yml --env-file backend/.env exec -T \
     -e SYSADMIN_EMAIL=EMAIL -e SYSADMIN_PASSWORD backend node scripts/create_sysadmin.js
   unset SYSADMIN_PASSWORD
   ```

3. Buat akun responden SUS (nama database harus memuat `demo` atau `test`), lalu ambil CSV kredensialnya:

   ```bash
   docker compose -f docker-compose.prod.yml --env-file backend/.env exec -T \
     -e ALLOW_RESPONDEN_DATA=true -e RESP_CSV=/tmp/resp.csv backend node scripts/create_respondent_accounts.js
   (umask 077; docker compose -f docker-compose.prod.yml --env-file backend/.env exec -T backend cat /tmp/resp.csv > ~/resp_kredensial.csv)
   docker compose -f docker-compose.prod.yml --env-file backend/.env exec -T backend rm /tmp/resp.csv
   ```

   Menjalankan ulang skrip ini mengganti semua kata sandi responden.

### Cadangan dan pemantauan

Service `backup` mencadangkan database dan gambar unggahan ke `./backups` setiap hari pukul 02:00 WIB (14 salinan terakhir).
Uji pemulihannya ke database sementara:

```bash
docker compose -f docker-compose.prod.yml --env-file backend/.env exec backup bash /scripts/restore_test.sh
```

Berkas cadangan masih satu disk dengan server dan berisi data pengguna, jadi salin berkala ke tempat lain yang aman.
Untuk pemberitahuan saat situs mati, daftarkan `https://DOMAIN/api/health` di layanan pemantau uptime.

### Sesi SUS

Untuk sesi SUS di satu WiFi, isi `AUTH_RATE_LIMIT_MAX=100` di `backend/.env`, lalu jalankan `up -d backend`. Kosongkan lagi setelah sesi selesai.

Gambar produk bawaan ikut di image backend dan disalin ke volume `uploads` hanya saat volume itu pertama kali dibuat.
Database, backend, dan chatbot tidak dibuka ke internet.

## Variabel lingkungan

Daftar nama variabel ada di `backend/.env.example` (tanpa nilai). Rahasia (JWT, kunci Midtrans, password database,
`CHATBOT_API_KEY`, dan sejenisnya) hanya disimpan di `backend/.env` pada mesin masing-masing, tidak pernah di repositori.

## Tes

Tes backend memakai Jest dan database PostgreSQL terpisah (`DB_NAME_TEST`, berbeda dari `DB_NAME`). Skema uji ada di `backend/tests/schema.sql`.

```bash
cd backend
npm ci
npm test
```

CI GitHub Actions (`.github/workflows/ci.yml`) menjalankan tes yang sama dan gagal bila ada tes yang dilewati.
Tes chatbot ada di `chatbot-api/tests/`. Tes alur lewat browser ada di `e2e/`.

## Dokumentasi lain

- `docs/postman/`: koleksi Postman untuk endpoint API.
- `backend/scripts/README_seed_demo.md`: data demo dan skrip uji beban.
- `backend/tests/README.md`: catatan tes backend.
