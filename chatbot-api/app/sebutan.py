"""Mengenali parfum yang disebut dengan NAMANYA ("notes California Blue", "ada Dior Sauvage?").

Dijalankan sebelum pembacaan preferensi aroma. Tanpa langkah ini kata di dalam nama ikut dibaca sebagai
selera ("Tom Ford Oud Wood" -> cari wangi wood, "California Blue" -> cari notes blue).
"""
from dataclasses import dataclass
from typing import Dict, List, Optional

from app import extras
from app.nlu import EKSPLISIT, SAPAAN_KATA, SLANG, STOP_NOTES
from app.profiles import KATA_GENDER, KATA_PROFIL, SITUASI
from app.recommender import KATA_BANTU, FILLER_NAMA, STOP_NAMA, Recommender, _norm

# Penulisan brand yang sama artinya -> bentuk yang dipakai di data
ALIAS_BRAND = {
    "yves saint laurent": "ysl", "saint laurent": "ysl", "parfums de marly": "pdm",
    "maison francis kurkdjian": "mfk", "mfr": "mfk", "jean paul gaultier": "jpg", "calvin klein": "ck",
    "louis vuitton": "lv", "dolce gabbana": "dg", "dolce and gabbana": "dg", "d g": "dg",
    "maison margiela": "margiela",
}
BRAND_TAMBAHAN = {"lv", "dg", "mfk", "pdm", "vilhelm parfumerie", "kilian", "sospiro", "dkny", "tiziana terenzi",
                  "roja", "amouage", "guerlain", "bentley", "rasasi", "al haramain", "ariana grande", "coach",
                  "moschino", "valentino", "chloe", "marc jacobs", "the body shop", "frederic malle", "acqua di parma",
                  "penhaligons", "diptyque", "replica"}

KATA_INFO = {"notes", "note", "wanginya", "baunya", "aromanya", "ceritakan", "ceritain", "jelaskan", "jelasin",
             "tentang", "detail", "deskripsi", "info", "gimana", "bagaimana", "karakter", "karakternya", "tahan",
             "awet", "ketahanan", "kandungan", "review", "kelebihan", "kekurangan", "wangi", "aroma", "apa", "itu"}
KATA_BANDING = {"banding", "bandingkan", "bandingin", "dibanding", "vs", "versus", "beda", "bedanya", "perbedaan"}

# Kata yang bukan bagian nama parfum
_BUKAN_NAMA = (KATA_BANTU | FILLER_NAMA | EKSPLISIT | SAPAAN_KATA | STOP_NOTES | extras.AMBANG_PASIF
               | extras.KATA_BUANG_NAMA | extras.KONTEKS_PARFUM | KATA_INFO | KATA_BANDING
               | extras.TRIGGER_MIRIP_KATA | set(SLANG) | set(SLANG.values())
               | {"brand", "merk", "merek", "suka", "biasa", "pakai", "pake", "punya", "jual", "aku", "saya", "gue",
                  "gw", "kamu", "bukan", "lagi", "kalau", "kalo", "dan", "atau", "tapi", "juga", "murah", "lebih",
                  "beli", "pernah", "coba", "dupenya", "versi", "original", "ori", "asli", "di", "sini", "toko"})


@dataclass
class Sebutan:
    toko: List[int]                 # index produk toko yang disebut namanya
    item: Optional[Dict] = None     # parfum luar yang datanya kita punya (referensi / inspirator)
    nama_luar: str = ""             # parfum luar yang datanya TIDAK kita punya
    brand_luar: str = ""            # hanya brand luar yang disebut
    ditanya: str = ""               # nama seperti yang ditulis user


def samakan(teks: str) -> str:
    t = f" {_norm(teks)} "
    for panjang in sorted(ALIAS_BRAND, key=len, reverse=True):
        t = t.replace(f" {panjang} ", f" {ALIAS_BRAND[panjang]} ")
    return " ".join(t.split())


def judul(nama: str) -> str:
    kecil = {"de", "du", "la", "le", "of", "the", "and"}
    singkatan = {"ysl", "pdm", "mfk", "lv", "dg", "ck", "jpg", "dkny"}
    return " ".join(w.upper() if w in singkatan else w if w in kecil and i else w.capitalize()
                    for i, w in enumerate(nama.split()))


class PencariNama:
    def __init__(self, rec: Recommender):
        self.rec = rec
        umum = (set(KATA_PROFIL) | rec.vocab_notes | SAPAAN_KATA
                | {w for s in SITUASI.values() for k in s["kata"] for w in k.split()}
                | {w for ws in KATA_GENDER.values() for w in ws})
        self.umum = umum
        # (nama, brand, index); nama satu kata yang juga kata sehari-hari (Sore, Eden) wajib disebut bersama brand
        self.nama_toko = sorted(((n, samakan(b), i, n in umum or len(n) < 4)
                                 for i, (n, b) in enumerate(zip(rec.norm_nama_toko, rec.norm_brand_toko)) if n),
                                key=lambda x: -len(x[0]))
        self.brand_toko = {samakan(b) for b in rec.norm_brand_toko if b}
        self.inspirasi = [(set(samakan(it["nama"]).split()) - STOP_NAMA, it)
                          for it in rec.index_nama if it["sumber"] == "inspirasi"]
        self.brand_luar = sorted({samakan(b) for b in extras.BRAND_LUAR} | BRAND_TAMBAHAN, key=len, reverse=True)

    # ------------------------------------------------------------------
    def cari(self, pesan: str) -> Sebutan:
        teks = f" {samakan(pesan)} "
        toko, sisa = [], teks
        for nama, brand, i, butuh_brand in self.nama_toko:
            if f" {nama} " in sisa and (not butuh_brand or f" {brand} " in teks):
                toko.append((sisa.index(f" {nama} "), i))
                sisa = sisa.replace(f" {nama} ", " | ", 1)
        if toko:
            return Sebutan([i for _, i in sorted(toko)])

        brand = next((b for b in self.brand_luar if f" {b} " in teks and b not in self.brand_toko), "")
        punya_brand_toko = next((b for b in sorted(self.brand_toko, key=len, reverse=True) if f" {b} " in teks), "")
        if not brand and not punya_brand_toko:
            return Sebutan([])
        kunci = brand or punya_brand_toko
        nama = self._nama_setelah(teks, kunci)
        if not nama:
            return Sebutan([], brand_luar=brand)
        # brand toko + kata selera biasa ("Mykonos yang segar") bukan penyebutan nama parfum
        if not brand and all(w in self.umum for w in nama.split()):
            return Sebutan([])
        item = self._cocok(brand or punya_brand_toko, nama)
        if item:
            return Sebutan([], item=item, ditanya=f"{kunci} {nama}")
        return Sebutan([], nama_luar=f"{kunci} {nama}")

    @staticmethod
    def _nama_setelah(teks: str, brand: str) -> str:
        """Kata-kata tepat setelah brand; kalau kosong, tepat sebelumnya ('sauvage dari dior')."""
        kiri, kanan = teks.split(f" {brand} ", 1)
        hasil = []
        for w in kanan.split():
            if w in _BUKAN_NAMA and not (w in STOP_NAMA and hasil):
                break
            hasil.append(w)
        if not hasil:
            for w in reversed([w for w in kiri.split()]):
                if w in {"dari", "by", "punya", "nya"} and not hasil:
                    continue
                if w in _BUKAN_NAMA:
                    break
                hasil.insert(0, w)
        while hasil and hasil[-1] in STOP_NAMA:
            hasil.pop()
        return " ".join(hasil[:5])

    def _cocok(self, brand: str, nama: str) -> Optional[Dict]:
        kata = set(nama.split()) - STOP_NAMA
        if not kata:
            return None
        lengkap = kata | (set(brand.split()) - STOP_NAMA)
        terbaik = None
        for tok, it in self.inspirasi:
            tanpa_brand = tok - set(brand.split())
            # brand di data harus sama, atau memang tidak ditulis ("Sauvage Elixir")
            brand_lain = any(set(b.split()) <= tok for b in self.brand_luar if b != brand)
            if brand_lain or not kata <= tanpa_brand:
                continue
            nilai = len(lengkap & tok) / len(lengkap | tok)
            if nilai >= 1 / 3 and (terbaik is None or nilai > terbaik[0]):
                terbaik = (nilai, it)
        # data pembanding: brand DAN semua kata nama harus cocok
        for it in self.rec.index_nama:
            if it["sumber"] != "referensi" or samakan(it["brand"]) != brand:
                continue
            tok = set(it["norm_nama"].split()) - STOP_NAMA
            if tok and kata <= tok:
                nilai = len(kata) / len(tok)
                if nilai >= 0.5 and (terbaik is None or nilai > terbaik[0]):
                    terbaik = (nilai, it)
        return terbaik[1] if terbaik else None

    def terinspirasi_brand(self, brand: str) -> List[int]:
        """Produk toko yang terinspirasi parfum dari brand ini."""
        cari = set(brand.split())
        return [j for tok, it in self.inspirasi if cari <= tok for j in it["idx_toko"]]
