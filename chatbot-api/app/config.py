"""Semua konfigurasi dibaca dari environment variable / file .env"""
import os
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("API_KEY", "")

# "excel" -> baca semua file .xlsx/.csv di folder DATA_DIR (untuk development)
# "postgres" -> baca dari database PostgreSQL (untuk produksi)
DATA_SOURCE = os.getenv("DATA_SOURCE", "excel").lower()

DATA_DIR = os.getenv("DATA_DIR", "data")
# folder dataset pembanding (parfum di luar toko, dipakai untuk fitur "yang mirip ...")
REFERENSI_DIR = os.getenv("REFERENSI_DIR", "data/referensi")

DATABASE_URL = os.getenv("DATABASE_URL", "")
DB_TABLE = os.getenv("DB_TABLE", "parfum")

# Sesi yang tidak aktif lebih dari ini akan dihapus dari memori
SESSION_TTL_MINUTES = int(os.getenv("SESSION_TTL_MINUTES", "60"))

# --- tampilan product card di frontend ---
# Contoh: IMAGE_BASE_URL=https://cdn.decanttemcy.com/products  -> image_url = BASE/<image_filename>
IMAGE_BASE_URL = os.getenv("IMAGE_BASE_URL", "").rstrip("/")
# Contoh: PRODUCT_URL_TEMPLATE=https://decanttemcy.com/produk/{product_id}
PRODUCT_URL_TEMPLATE = os.getenv("PRODUCT_URL_TEMPLATE", "")

# Muat ulang data parfum dari database tiap sekian menit (hanya DATA_SOURCE=postgres). 0 = matikan.
RELOAD_MINUTES = int(os.getenv("RELOAD_MINUTES", "5"))
