"""Penguat Mincy: penjaga topik, pertanyaan harga/stok, urutan (termurah/terawet/terlaris),
anggaran, brand yang belum ada di katalog, dan wangi yang tidak dikenal.

Semua aturan di sini murni berbasis kata (tanpa model tambahan) supaya cepat, deterministik,
dan mudah diuji.
"""
import re
from typing import Optional, Set

# kata yang menandakan user memang sedang membicarakan parfum
KONTEKS_PARFUM = {"parfum", "parfume", "perfume", "wangi", "aroma", "bau", "harum", "decant", "botol",
                  "semprot", "notes", "note", "fragrance", "scent", "wanginya", "baunya"}

# topik di luar parfum (kalau muncul tanpa konteks parfum -> tolak sopan)
LUAR_TOPIK = {
    "resep", "masak", "memasak", "nasi", "goreng", "cuaca", "hujan", "presiden", "menteri", "politik", "pemilu",
    "matematika", "fisika", "kimia", "biologi", "pr", "tugas", "skripsi", "coding", "kode", "program", "python",
    "javascript", "website", "web", "aplikasi", "bitcoin", "kripto", "crypto", "saham", "forex", "emas",
    "fotosintesis", "terjemahin", "terjemahkan", "translate", "jepang", "inggris", "berita", "bola", "skor",
    "film", "lagu", "musik", "game", "gim", "horoskop", "zodiak", "ramalan", "dokter", "obat", "sakit",
    "penyakit", "pacar", "mantan", "curhat", "sedih", "galau", "puisi", "pantun", "cerita", "dongeng",
    "lelucon", "joke", "candaan", "hotel", "tiket", "pesawat", "kereta", "ojek", "gojek", "pinjaman", "pinjol",
    "kuliah", "dosen", "ujian", "soal", "essay", "esai", "makalah",
}
# "tugas/kuliah/soal" juga sering muncul di kalimat parfum ("parfum buat kuliah") -> hanya dihitung
# kalau tidak ada konteks parfum, jadi aman.

IDENTITAS = [("kamu", "siapa"), ("siapa", "kamu"), ("siapa", "namamu"), ("nama", "kamu"), ("dibuat", "siapa"),
             ("siapa", "pembuat"), ("kamu", "bot"), ("kamu", "robot"), ("kamu", "ai"), ("kamu", "manusia")]

KATA_HARGA = {"harga", "harganya", "price", "berapa", "berapaan", "brp", "hrg", "biaya"}
KATA_STOK = {"stok", "stock", "ready", "tersedia", "sisa", "kosong", "habis", "available"}
KATA_BUANG_NAMA = KATA_HARGA | KATA_STOK | {"ukuran", "ml", "1ml", "2ml", "3ml", "5ml", "10ml", "1", "2", "3", "5", "10", "per", "kah", "ya",
                                              "apakah", "masih", "ga", "gak", "tidak", "nggak", "sih", "dong"}

KATA_MURAH = {"termurah", "murah", "hemat", "irit", "terjangkau", "ekonomis", "pelajar", "mahasiswa"}
KATA_MAHAL = {"termahal", "mewah", "eksklusif"}
KATA_AWET = {"awet", "terawet", "tahan", "bertahan", "longlasting", "lama"}
KATA_LARIS = {"terlaris", "laris", "bestseller", "best", "populer", "favorit", "terjual", "terpopuler",
              "banyak", "diminati", "hits"}

# brand terkenal yang (belum) ada di katalog; dipakai untuk jawaban jujur "brand itu belum tersedia"
BRAND_LUAR = {
    "chanel", "dior", "ysl", "yves saint laurent", "creed", "tom ford", "jo malone", "versace", "armani",
    "giorgio armani", "hugo boss", "boss", "davidoff", "calvin klein", "ck", "paco rabanne", "lancome",
    "gucci", "prada", "bvlgari", "hermes", "montblanc", "givenchy", "maison margiela", "margiela", "byredo",
    "le labo", "mfk", "maison francis kurkdjian", "xerjoff", "parfums de marly", "nishane", "initio",
    "burberry", "azzaro", "issey miyake", "jean paul gaultier", "jpg", "carolina herrera", "viktor rolf",
    "mancera", "lattafa", "armaf", "ralph lauren", "dolce gabbana", "d g", "narciso rodriguez", "kenzo",
    "lacoste", "nautica", "adidas", "zara", "victoria secret", "bath body works", "elizabeth arden",
}

AMBANG_PASIF = {"yang", "dengan", "apa", "ada", "nya", "ya", "kak", "gak", "ga", "tidak", "dong", "deh", "nih",
                "buat", "untuk", "sih", "itu", "kayak", "kaya", "seperti", "mirip", "wangi", "aroma", "bau",
                "parfum", "parfume", "apakah", "cari", "carikan", "cariin", "yg", "banget", "bgt", "sekali",
                "agak", "sedikit", "dan", "atau", "tapi", "kalau", "kalo", "yang", "lebih", "gimana", "bagaimana",
                "harum", "khas", "tertentu", "seperti", "tipe", "jenis", "macam"}


def _angka(teks: str) -> Optional[int]:
    """'100rb' -> 100000, '1,5jt' -> 1500000, '75k' -> 75000, 'rp 50.000' -> 50000."""
    m = re.search(r"(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?\b", teks)
    if not m:
        return None
    angka, satuan = m.group(1), m.group(2)
    if satuan in ("jt", "juta"):
        return int(float(angka.replace(",", ".")) * 1_000_000)
    if satuan in ("rb", "ribu", "k"):
        return int(float(angka.replace(",", ".")) * 1_000)
    bersih = re.sub(r"[.,]", "", angka)
    return int(bersih) if bersih.isdigit() else None


def parse_anggaran(pesan: str):
    """Kembalikan (anggaran_rp, ukuran) atau (None, None). Ukuran default 5ml."""
    t = re.sub(r"\s+", " ", pesan.lower().replace("rp.", "rp").replace("rp ", "rp"))
    kunci = r"(?:di ?bawah|dibawah|maks(?:imal)?|max|budget|anggaran|kurang dari|dibawah|under|<=?|sampai|paling mahal|batas)"
    m = re.search(kunci + r"\s*(?:rp)?\s*(\d+(?:[.,]\d+)?\s*(?:rb|ribu|k|jt|juta)?)", t)
    if not m:
        m = re.search(r"(?:rp)?\s*(\d+(?:[.,]\d+)?\s*(?:rb|ribu|k|jt|juta))\s*(?:an|aja|saja)?\b", t)
    if not m:
        return None, None
    nilai = _angka(m.group(1))
    if not nilai or nilai < 1000:
        return None, None
    uk = re.search(r"\b(10|[1235]) ?ml\b", t)
    return nilai, (f"{uk.group(1)}ml" if uk else "5ml")


def tanya_identitas(token: list) -> bool:
    s = set(token)
    return any(a in s and b in s for a, b in IDENTITAS)


def luar_topik(token: list) -> Optional[str]:
    """None kalau masih soal parfum, 'curhat' untuk curhat, 'umum' untuk topik lain."""
    s = set(token)
    if s & KONTEKS_PARFUM:
        return None
    kena = s & LUAR_TOPIK
    if not kena:
        return None
    if kena & {"curhat", "sedih", "galau", "pacar", "mantan"}:
        return "curhat"
    return "umum"


def brand_luar(pesan_norm: str, brand_toko_norm: Set[str]) -> Optional[str]:
    teks = f" {pesan_norm} "
    for b in sorted(BRAND_LUAR, key=len, reverse=True):
        if f" {b} " in teks and b not in brand_toko_norm:
            return b
    return None


def wangi_asing(token: list, dikenal: Set[str]) -> Optional[str]:
    """Kata setelah 'wangi/aroma/bau' yang tidak dikenal sama sekali (mis. 'wangi durian')."""
    for i, tk in enumerate(token[:-1]):
        if tk in {"wangi", "aroma", "bau", "harum", "wanginya", "baunya"}:
            for nxt in token[i + 1:i + 3]:
                if nxt in AMBANG_PASIF or nxt in KONTEKS_PARFUM:
                    continue
                if len(nxt) >= 4 and nxt not in dikenal:
                    return nxt
                break
    return None

TRIGGER_MIRIP_KATA = {"mirip", "miripin", "serupa", "kayak", "kaya", "seperti", "setara", "dupe", "clone",
                      "alternatif", "pengganti", "semacam", "sejenis"}

TERIMA_KASIH = {"makasih", "makasi", "thanks", "thx", "tengkyu", "terimakasih", "thank"}

# pengetahuan umum parfum (bukan kebijakan toko, jadi aman dijawab); kunci = kata pemicu
FAQ = [
    ({"edp", "edt", "edc", "extrait", "konsentrasi"},
     "Singkatnya kak: EDT (Eau de Toilette) lebih ringan dan tahan sekitar 3-5 jam, EDP (Eau de Parfum) lebih "
     "pekat dan tahan sekitar 6-8 jam, sedangkan Extrait paling pekat dan bisa 10 jam lebih. Konsentrasi tiap "
     "produk ada di kartu produknya ya."),
    ({"decant", "dekan"},
     "Decant itu parfum asli yang dipindahkan dari botol utama ke botol kecil (di sini 1 sampai 10 ml), jadi "
     "kamu bisa coba wanginya dulu tanpa harus beli botol penuh."),
    ({"sillage", "projection", "proyeksi"},
     "Sillage itu jejak wangi yang tertinggal di sekitar pemakainya. Data sillage belum ada di katalog, jadi "
     "Mincy memperkirakan kekuatan wangi dari karakter aroma dan ketahanannya."),
]
KEBIJAKAN_TOKO = {"ongkir", "pengiriman", "kirim", "resi", "retur", "refund", "kembali", "garansi", "bayar",
                  "pembayaran", "cod", "cicilan", "voucher", "diskon", "promo", "alamat", "cabang", "offline"}
JAWAB_KEBIJAKAN = ("Untuk soal pengiriman, pembayaran, voucher, dan pengembalian, detailnya muncul saat checkout "
                   "dan di halaman pesananmu kak. Kalau masih ragu, hubungi admin toko. Mincy fokus bantu pilih "
                   "parfum, cek harga, dan stok.")


def faq(token: list):
    s = {t[:-3] if t.endswith("nya") and len(t) > 5 else t for t in token}
    tanya = {"apa", "itu", "maksud", "artinya", "bedanya", "beda", "perbedaan", "jelasin", "jelaskan"}
    rank = KATA_LARIS | KATA_MURAH | KATA_MAHAL | {"rekomendasi", "cariin", "carikan", "harga", "stok"}
    for pemicu, jawab in FAQ:
        if s & pemicu and s & tanya and not (s & rank):
            return jawab
    if s & KEBIJAKAN_TOKO and not s & KONTEKS_PARFUM - {"parfum"}:
        return JAWAB_KEBIJAKAN
    return None
