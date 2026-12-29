# AI Chatbot Parfum - API

Chatbot rekomendasi parfum berbasis data katalog toko (bukan chatbot umum).
Dibuat dengan FastAPI. Rekomendasi hanya diambil dari tabel parfum di database.

## Menjalankan (lokal)
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # lalu isi API_KEY (dan DATABASE_URL kalau pakai PostgreSQL)
python -m uvicorn app.main:app --reload --port 8000
```
Dokumentasi interaktif: http://localhost:8000/docs

## Menjalankan dengan Docker
```bash
docker build -t chatbot-parfum .
docker run -p 8000:8000 --env-file .env chatbot-parfum
```

## Konfigurasi (.env)
| Variabel | Keterangan |
|---|---|
| API_KEY | Kunci untuk header X-API-Key (wajib) |
| DATA_SOURCE | `excel` (dev) atau `postgres` (produksi) |
| DATABASE_URL | Koneksi PostgreSQL (kalau DATA_SOURCE=postgres) |
| DB_TABLE | Nama tabel parfum (default `parfum`) |

Kolom yang dibaca dari tabel: product_id, brand, product_name, gender, top_notes,
middle_notes, base_notes, main_accords, characteristic, description, is_active.

## Endpoint
Semua endpoint (kecuali /health) wajib header `X-API-Key: <API_KEY>`.

**POST /api/chat**
```json
{"session_id": "user-123", "message": "rekomendasikan parfum buah tapi manis"}
```
Respons:
```json
{"reply": "teks balasan", "recommendations": null}
```
`recommendations` berisi daftar `{product_id, product_name, brand, score}` saat bot
memberi rekomendasi, selain itu `null`. Gunakan `session_id` yang sama untuk satu
percakapan (bot bertanya dulu soal top/middle/base notes, lalu merekomendasikan).

`unknown_perfume` berisi nama parfum yang ditanyakan tetapi datanya tidak dimiliki Mincy (selain itu `null`).
Backend memakainya untuk pencarian web bila `GEMINI_SEARCH=true`.

**POST /api/reload** - muat ulang data parfum setelah database berubah.
**GET /health** - cek server hidup (tanpa API key).

Kode error: 401 API key salah, 422 format request salah.

## Catatan untuk tim backend
- Panggil API ini dari **server backend**, jangan dari browser (API key akan terlihat).
- Sesi disimpan di memori (1 worker). Untuk banyak worker/server, pindahkan ke Redis/database.
- Pasang HTTPS (Nginx/reverse proxy) di depan saat produksi.

## Tes
```bash
python -m tests.uji_nama     # parfum yang disebut namanya: detail, banding, inspirasi, tidak dikenal
python -m tests.uji_andal    # gender, harga, urutan, topik
python -m tests.pengujian    # 60 kasus fungsional
```
Sejak nama parfum luar dikenali lewat kolom `inspirator`, empat kasus kategori 4 di `pengujian` (Dior Sauvage,
Creed Aventus, Chanel, Baccarat Rouge 540) menampilkan produk yang terinspirasi, padahal kriterianya masih "tidak ditemukan".
