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

Sertifikat diambil dulu dengan certbot di host (`certbot certonly --standalone -d DOMAIN`) sebelum stack dijalankan.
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
Tes chatbot ada di `chatbot-api/tests/`.

## Dokumentasi lain

- `docs/postman/`: koleksi Postman untuk endpoint API.
- `backend/scripts/README_seed_demo.md`: data demo dan skrip uji beban.
- `backend/tests/README.md`: catatan tes backend.
