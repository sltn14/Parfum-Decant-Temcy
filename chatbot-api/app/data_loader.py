"""Mengambil data parfum dari folder data/ (Excel/CSV, boleh banyak file) atau PostgreSQL."""
import glob
import os
import re

import pandas as pd

from app import config

KOLOM_RELEVAN = [
    "product_id", "brand", "product_name", "gender",
    "top_notes", "middle_notes", "base_notes",
    "main_accords", "characteristic", "description",
]
KOLOM_TEKS = [
    "gender", "top_notes", "middle_notes", "base_notes",
    "main_accords", "characteristic", "description",
]
# kolom tambahan untuk product card (cost_price_per_ml sengaja TIDAK diambil: data internal)
KOLOM_TEKS_EKSTRA = ["concentration", "inspirator", "longevity_display", "pros", "cons", "image_filename"]
KOLOM_ANGKA_EKSTRA = ["longevity_hours", "price_1ml", "price_2ml", "price_3ml", "price_5ml", "price_10ml", "stock_ml",
                      "sold_count"]
KOLOM_SEMUA = KOLOM_RELEVAN + KOLOM_TEKS_EKSTRA + KOLOM_ANGKA_EKSTRA

# nama kolom lain yang dikenali -> nama kolom standar
ALIAS = {
    "product_id": ["product_id", "id"],
    "brand": ["brand", "brand_name", "merek", "merk"],
    "product_name": ["product_name", "name", "nama", "nama_produk", "nama_parfum",
                     "perfume", "perfume_name", "produk", "parfum", "variant", "varian"],
    "gender": ["gender", "jenis_kelamin", "untuk"],
    "top_notes": ["top_notes", "top_note", "top", "notes_atas"],
    "middle_notes": ["middle_notes", "middle_note", "middle", "mid_notes",
                     "heart_notes", "heart_note", "heart"],
    "base_notes": ["base_notes", "base_note", "base", "notes_dasar"],
    "main_accords": ["main_accords", "main_accord", "accords", "accord"],
    "characteristic": ["characteristic", "characteristics", "karakter", "kategori"],
    "description": ["description", "deskripsi", "desc"],
    "is_active": ["is_active", "active", "aktif"],
    "concentration": ["concentration", "concentrate", "konsentrasi"],
    "inspirator": ["inspirator", "inspired_by"],
    "longevity_hours": ["longevity_hours"],
    "longevity_display": ["longevity_display", "longevity", "ketahanan"],
    "pros": ["pros", "kelebihan"],
    "cons": ["cons", "kekurangan"],
    "price_1ml": ["price_1ml"], "price_2ml": ["price_2ml"],
    "price_3ml": ["price_3ml"], "price_5ml": ["price_5ml"],
    "price_10ml": ["price_10ml"],
    "stock_ml": ["stock_ml", "stok_ml", "stock", "stok"],
    "sold_count": ["sold_count", "terjual"],
    "image_filename": ["image_filename", "image", "gambar", "foto"],
}
PETA_ALIAS = {a: baku for baku, daftar in ALIAS.items() for a in daftar}


# kolom bernomor, mis. top_notes1, mid_notes2, base_notes10 -> digabung jadi satu kolom
RE_BERNOMOR = re.compile(r"^(top|mid|middle|heart|base)_?notes?_?(\d+)$")
LEVEL_KOLOM = {"top": "top_notes", "mid": "middle_notes", "middle": "middle_notes",
               "heart": "middle_notes", "base": "base_notes"}


def _norm_kolom(nama) -> str:
    return re.sub(r"[^a-z0-9]+", "_", str(nama).lower()).strip("_")


def _kolom_dikenal(df: pd.DataFrame) -> int:
    return sum(1 for c in df.columns
               if _norm_kolom(c) in PETA_ALIAS or RE_BERNOMOR.match(_norm_kolom(c)))


def _baca_csv(path: str, header: int) -> pd.DataFrame:
    for enc in ("utf-8-sig", "utf-8", "latin-1"):
        try:
            return pd.read_csv(path, header=header, encoding=enc)
        except UnicodeDecodeError:
            continue
    return pd.read_csv(path, header=header, encoding="latin-1")


def _baca_file(path: str) -> pd.DataFrame:
    """Baca satu file; baris header dicari otomatis (baris ke-1 atau ke-2)."""
    xl, sheet = None, None
    if not path.lower().endswith(".csv"):
        xl = pd.ExcelFile(path)
        sheet = "Dataset" if "Dataset" in xl.sheet_names else xl.sheet_names[0]

    terbaik, skor_terbaik = None, -1
    for header in (0, 1):
        df = _baca_csv(path, header) if xl is None else pd.read_excel(xl, sheet_name=sheet, header=header)
        skor = _kolom_dikenal(df)
        if skor > skor_terbaik:
            terbaik, skor_terbaik = df, skor
    return terbaik


def _gabung(baris) -> str:
    return ", ".join(str(x).strip() for x in baris if pd.notna(x) and str(x).strip())


def _standarkan(df: pd.DataFrame, nama_file: str, label: str = "data") -> pd.DataFrame:
    df = df.copy()
    df.columns = [_norm_kolom(c) for c in df.columns]
    df = df.loc[:, ~df.columns.duplicated()]

    # gabungkan kolom bernomor (top_notes1..9 dst) menjadi satu kolom
    bernomor = {}
    for kolom in df.columns:
        m = RE_BERNOMOR.match(kolom)
        if m:
            bernomor.setdefault(LEVEL_KOLOM[m.group(1)], []).append((int(m.group(2)), kolom))
    for baku, daftar in bernomor.items():
        if baku not in df.columns:
            df[baku] = df[[k for _, k in sorted(daftar)]].apply(_gabung, axis=1)

    ganti = {}
    for kolom in df.columns:
        baku = PETA_ALIAS.get(kolom)
        if baku and baku not in ganti.values():
            ganti[kolom] = baku
    df = df.rename(columns=ganti)

    for wajib in ("brand", "product_name"):
        if wajib not in df.columns:
            raise RuntimeError(
                f"[{nama_file}] kolom '{wajib}' tidak ditemukan. "
                f"Kolom di file: {list(df.columns)}"
            )
    kosong = [k for k in KOLOM_TEKS if k not in df.columns]
    print(f"[{label}] {nama_file}: {len(df)} baris"
          + (f" | kolom tidak ada (diisi kosong): {kosong}" if kosong else ""))

    if "is_active" in df.columns:
        df = df[pd.to_numeric(df["is_active"], errors="coerce").fillna(1).astype(bool)]
    for kolom in KOLOM_TEKS:
        if kolom not in df.columns:
            df[kolom] = ""
    if "product_id" not in df.columns:
        df["product_id"] = pd.NA
    for kolom in KOLOM_TEKS_EKSTRA:
        if kolom not in df.columns:
            df[kolom] = ""
    for kolom in KOLOM_ANGKA_EKSTRA:
        if kolom not in df.columns:
            df[kolom] = pd.NA
    df = df.dropna(subset=["brand", "product_name"])
    return df[KOLOM_SEMUA].copy()


def _load_folder() -> pd.DataFrame:
    pola = ("*.xlsx", "*.csv")
    files = sorted(
        f for p in pola for f in glob.glob(os.path.join(config.DATA_DIR, p))
        if not os.path.basename(f).startswith(("~$", "."))
    )
    if not files:
        raise RuntimeError(f"Tidak ada file .xlsx/.csv di folder '{config.DATA_DIR}'")
    # parfum.xlsx (data awal) selalu dibaca duluan supaya product_id lamanya tetap
    files.sort(key=lambda f: (os.path.basename(f).lower() != "parfum.xlsx", f))

    bagian = [_standarkan(_baca_file(f), os.path.basename(f)) for f in files]
    df = pd.concat(bagian, ignore_index=True)

    # buang duplikat (brand + nama produk sama), simpan yang pertama
    kunci = df["brand"].astype(str).str.lower().str.strip() + "|" + \
        df["product_name"].astype(str).str.lower().str.strip()
    df = df[~kunci.duplicated(keep="first")].copy()

    # beri product_id baru untuk baris yang kosong atau bentrok
    df["product_id"] = pd.to_numeric(df["product_id"], errors="coerce")
    perlu_baru = df["product_id"].isna() | df["product_id"].duplicated(keep="first")
    mulai = int(df.loc[~perlu_baru, "product_id"].max() or 0) + 1
    df.loc[perlu_baru, "product_id"] = range(mulai, mulai + int(perlu_baru.sum()))
    df["product_id"] = df["product_id"].astype(int)
    return df


def load_referensi() -> pd.DataFrame:
    """Dataset pembanding (parfum di luar toko) dari folder data/referensi/.
    Hanya dipakai untuk mencari "yang mirip", tidak pernah direkomendasikan."""
    folder = config.REFERENSI_DIR
    files = sorted(
        f for p in ("*.xlsx", "*.csv") for f in glob.glob(os.path.join(folder, p))
        if not os.path.basename(f).startswith(("~$", "."))
    )
    if not files:
        return pd.DataFrame(columns=KOLOM_SEMUA)

    bagian = [_standarkan(_baca_file(f), os.path.basename(f), "referensi") for f in files]
    df = pd.concat(bagian, ignore_index=True)
    kunci = df["brand"].astype(str).str.lower().str.strip() + "|" + \
        df["product_name"].astype(str).str.lower().str.strip()
    df = df[~kunci.duplicated(keep="first")].copy()
    for kolom in KOLOM_TEKS + KOLOM_TEKS_EKSTRA:
        df[kolom] = df[kolom].fillna("")
    return df.reset_index(drop=True)


def _load_postgres() -> pd.DataFrame:
    from sqlalchemy import create_engine, text

    if not config.DATABASE_URL:
        raise RuntimeError("DATABASE_URL belum diisi di file .env")

    import time
    engine = create_engine(config.DATABASE_URL, pool_pre_ping=True)
    # SELECT * lalu dipetakan lewat alias kolom yang sama dengan file Excel/CSV
    query = text(f"SELECT * FROM {config.DB_TABLE}")
    terakhir = None
    for percobaan in range(5):   # database kadang belum siap tepat saat container start
        try:
            with engine.connect() as conn:
                mentah = pd.read_sql(query, conn)
            engine.dispose()
            return _standarkan(mentah, config.DB_TABLE, "postgres")
        except Exception as e:   # noqa: BLE001
            terakhir = e
            time.sleep(2 * (percobaan + 1))
    raise RuntimeError(f"Gagal membaca tabel {config.DB_TABLE}: {terakhir}")


def load_dataframe() -> pd.DataFrame:
    if config.DATA_SOURCE == "postgres":
        df = _load_postgres()
    elif config.DATA_SOURCE == "excel":
        df = _load_folder()
    else:
        raise RuntimeError("DATA_SOURCE harus 'excel' atau 'postgres'")

    df = df[KOLOM_SEMUA].copy()
    for kolom in KOLOM_TEKS + KOLOM_TEKS_EKSTRA:
        df[kolom] = df[kolom].fillna("")
    for kolom in KOLOM_ANGKA_EKSTRA:
        df[kolom] = pd.to_numeric(df[kolom], errors="coerce")
    # kalau main_accords kosong (mis. dataset lokal), isi dengan 3 notes pertama supaya
    # Mincy tetap bisa menyebut "wangi"-nya
    kosong = df["main_accords"].astype(str).str.strip() == ""
    if kosong.any():
        def pertama(kolom):
            return df.loc[kosong, kolom].astype(str).str.split(",").str[0].str.strip()
        gabung = pertama("top_notes") + ", " + pertama("middle_notes") + ", " + pertama("base_notes")
        df.loc[kosong, "main_accords"] = gabung.str.replace(r"(, )+$|^(, )+", "", regex=True) \
            .str.replace(r"(, ){2,}", ", ", regex=True)
    # index harus 0..n-1 supaya cocok dengan baris matriks skor
    return df.reset_index(drop=True)