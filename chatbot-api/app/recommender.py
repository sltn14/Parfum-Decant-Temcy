"""Otak chatbot: skoring aroma/situasi/intensitas, pencocokan notes, brand, dan pencarian yang mirip."""
import difflib
import re
from typing import Dict, List, Optional

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app import config
from app.nlu import EKSPLISIT, GANTI, SAPAAN_KATA, STOP_NOTES, Preferensi
from app.profiles import (INTENSITAS, KATA_GENDER, KATA_KUAT, KATA_PROFIL, KATA_RINGAN, PROFIL,
                          SITUASI)

KATA_UMUM_BRAND = {"perfume", "perfumery", "co", "and"}

# kata yang dibuang saat menebak nama parfum dari kalimat user
KATA_BANTU = {"yang", "parfum", "parfume", "dari", "sama", "dengan", "aku", "mau", "cari", "ada",
              "apa", "ya", "kak", "kayak", "kaya", "itu", "punya", "nya", "mirip", "miripin",
              "serupa", "seperti", "setara", "dupe", "clone", "alternatif", "pengganti",
              "semacam", "sejenis", "yg", "dong", "deh", "gak", "ga", "tidak"}

# kata yang diabaikan saat mencocokkan NAMA parfum (nama parfum sering ditulis berbeda-beda)
STOP_NAMA = {"de", "du", "la", "le", "les", "the", "of", "eau", "edp", "edt", "pour", "parfum", "perfume",
             "extrait", "cologne", "toilette", "and"}
FILLER_NAMA = {"ny", "nya", "sih", "nih", "kakak", "min", "mincy", "bisa", "tolong", "carikan", "cariin",
               "rekomendasi", "rekomendasikan", "wangi", "aroma", "produk", "yang", "dari", "apa", "ada"}

UKURAN_JUAL = ("1ml", "3ml", "5ml", "10ml")   # 2 ml sudah tidak dijual
BOBOT_POSISI = [1.0, 0.85, 0.7, 0.55, 0.45]   # accord pertama paling dominan
MIN_SKOR = 0.22          # di bawah ini dianggap tidak cocok
MIN_KOMPONEN = 0.35      # tiap karakter aroma yang diminta harus minimal terpenuhi sebesar ini


def bersihkan_teks(teks) -> str:
    teks = str(teks).lower()
    teks = re.sub(r"[^a-z\s,]", "", teks)
    return re.sub(r"\s+", " ", teks).strip()


def _norm(teks: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", str(teks).lower())).strip()


def _klip(x: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, x))


def _angka(x):
    try:
        return None if pd.isna(x) else float(x)
    except (TypeError, ValueError):
        return None


def rupiah(n) -> str:
    return "Rp" + f"{int(n):,}".replace(",", ".")


class Recommender:
    """Dibuat sekali saat server start, lalu dipakai oleh semua sesi."""

    def __init__(self, df: pd.DataFrame, referensi: Optional[pd.DataFrame] = None):
        self.df = df.reset_index(drop=True)
        self.ref = (referensi if referensi is not None else pd.DataFrame(columns=df.columns)) \
            .reset_index(drop=True)
        self._siapkan_produk()

        # Alias brand: nama lengkap + nama tanpa kata umum (perfume, co, dst)
        self.brand_alias: Dict[str, str] = {}
        for brand in self.df["brand"].dropna().unique():
            lengkap = _norm(brand)
            if lengkap:
                self.brand_alias[lengkap] = brand
            ringkas = " ".join(t for t in lengkap.split() if t not in KATA_UMUM_BRAND)
            if ringkas:
                self.brand_alias.setdefault(ringkas, brand)

        self._siapkan_pembanding()

    # ------------------------------------------------------------------
    # Persiapan data produk
    # ------------------------------------------------------------------
    def _siapkan_produk(self):
        def daftar(teks):
            return [x.strip().lower() for x in str(teks).split(",") if x.strip()]

        self.akor = [[(t, BOBOT_POSISI[min(j, 4)]) for j, t in enumerate(daftar(a)[:5])]
                     for a in self.df["main_accords"]]
        self.kar = [daftar(c) for c in self.df["characteristic"]]
        self.notes_level = {
            lv: [set(bersihkan_teks(t).replace(",", " ").split()) for t in self.df[kol]]
            for lv, kol in (("top", "top_notes"), ("middle", "middle_notes"), ("base", "base_notes"))
        }
        self.vocab_notes = set()
        for per_level in self.notes_level.values():
            for s in per_level:
                self.vocab_notes |= {w for w in s if len(w) >= 3}
        self.teks_pos = [bersihkan_teks(f"{d} {p}") for d, p in zip(self.df["description"], self.df["pros"])]
        self.teks_neg = [bersihkan_teks(c) for c in self.df["cons"]]
        self.stok = [_angka(x) for x in self.df["stock_ml"]]
        self.terjual = [_angka(x) for x in self.df["sold_count"]]
        self.awet_jam = [_angka(x) for x in self.df["longevity_hours"]]

    # ------------------------------------------------------------------
    # Skoring
    # ------------------------------------------------------------------
    @staticmethod
    def _bobot(tabel: Dict[str, float], term: str) -> float:
        if term in tabel:
            return tabel[term]
        ws = [tabel[w] for w in term.split() if w in tabel]
        return 0.8 * max(ws, key=abs) if ws else 0.0

    def _skor_accord(self, tabel: Dict[str, float], i: int) -> float:
        ac = self.akor[i]
        if not ac:
            return 0.0
        num = sum(pw * self._bobot(tabel, t) for t, pw in ac)
        den = sum(pw for _, pw in ac)
        a = _klip(num / den * 1.3, -1, 1)
        kb = _klip(max((self._bobot(tabel, t) for t in self.kar[i]), default=0.0), -1, 1)
        return 0.75 * a + 0.25 * kb

    def _hit_level(self, kata, i: int, level: Optional[str]) -> List[str]:
        levels = [level] if level else ["top", "middle", "base"]
        return [lv for lv in levels if self.notes_level[lv][i] & set(kata)]

    def skor_profil(self, nama: str, i: int, level: Optional[str] = None) -> float:
        p = PROFIL[nama]
        a = _klip(self._skor_accord(p["accord"], i))
        if not p["notes"]:
            return a
        levels = [level] if level else ["top", "middle", "base"]
        nl = len(self._hit_level(p["notes"], i, level)) / len(levels)
        return _klip((0.4 * a + 0.6 * nl) if level else (0.7 * a + 0.3 * nl))

    def skor_note(self, note: str, i: int, level: Optional[str] = None) -> float:
        hit = self._hit_level([note], i, None)
        if level:
            return 1.0 if level in hit else (0.3 if hit else 0.0)
        return [0.0, 0.6, 0.85, 1.0][len(hit)]

    def skor_situasi(self, sid: str, i: int) -> float:
        s = SITUASI[sid]
        a = _klip(self._skor_accord(s["accord"], i))
        pos = sum(1 for k in s["teks"] if k in self.teks_pos[i])
        neg = sum(1 for k in s["teks"] if k in self.teks_neg[i])
        t = min(1.0, 0.5 * pos) - min(1.0, 0.5 * neg)
        return _klip(0.8 * a + 0.2 * t)

    def skor_intensitas(self, nama: str, i: int) -> float:
        s = _klip(self._skor_accord(INTENSITAS[nama]["accord"], i))
        if nama == "kuat":
            s += 0.15 * (str(self.df.at[i, "concentration"]).lower() == "extrait")
            s += 0.1 * ((_angka(self.df.at[i, "longevity_hours"]) or 0) >= 10)
        return _klip(s)

    def _skor_neg(self, kunci: str, i: int) -> float:
        return self.skor_profil(kunci, i) if kunci in PROFIL else self.skor_note(kunci.replace("note:", ""), i)

    # ------------------------------------------------------------------
    # Pencarian berdasarkan preferensi
    # ------------------------------------------------------------------
    def cari(self, pref: Preferensi, top_n: int = 5, kecualikan=None, longgar: bool = False) -> Dict:
        kecualikan = set(kecualikan or [])
        komp = list(pref.profil.items()) + [("note:" + n, 1.0) for n in pref.notes]
        kandidat, habis = [], []
        for i in range(len(self.df)):
            if pref.brands and self.df.at[i, "brand"] not in pref.brands:
                continue
            pid = int(self.df.at[i, "product_id"])
            if pid in kecualikan:
                continue
            # gender: Male/Female memperbolehkan Unisex, tapi tidak lawan jenisnya
            gd = self.df.at[i, "gender"]
            if pref.gender == "Unisex" and gd != "Unisex":
                continue
            if pref.gender in ("Male", "Female") and gd not in (pref.gender, "Unisex"):
                continue
            if pref.budget:
                harga_uk = _angka(self.df.at[i, f"price_{pref.ukuran}"])
                if harga_uk is None or harga_uk > pref.budget:
                    continue
            sk = {k: (self.skor_profil(k, i, pref.level) if k in PROFIL
                      else self.skor_note(k[5:], i, pref.level)) for k, _ in komp}
            aroma = None
            if komp:
                tw = sum(w for _, w in komp)
                rata = sum(w * sk[k] for k, w in komp) / tw
                kuat = [sk[k] for k, w in komp if w >= 0.8]
                aroma = rata if longgar else 0.65 * rata + 0.35 * (min(kuat) if kuat else rata)
            sit_detail, sit = {}, None
            if pref.fleksibel:
                sit_detail = {sid: self.skor_situasi(sid, i) for sid in SITUASI}
                sit = 0.5 * (sum(sit_detail.values()) / len(sit_detail)) \
                    + 0.5 * min(sit_detail["siang"], sit_detail["malam"])
            elif pref.situasi:
                sit_detail = {sid: self.skor_situasi(sid, i) for sid in pref.situasi}
                sit = sum(sit_detail.values()) / len(sit_detail)
            inten = self.skor_intensitas(pref.intensitas, i) if pref.intensitas else None

            bagian = []
            if aroma is not None:
                bagian.append((0.55 if sit is not None else 1.0, aroma))
            if sit is not None:
                bagian.append((0.45 if aroma is not None else 1.0, sit))
            if inten is not None:
                bagian.append((0.25, inten))
            if not bagian:
                continue
            skor = sum(w * s for w, s in bagian) / sum(w for w, _ in bagian)
            skor -= sum(kuat_neg * 0.6 * self._skor_neg(k, i) for k, kuat_neg in pref.neg.items())
            skor = max(0.0, skor)
            if pref.gender in ("Male", "Female"):   # yang gendernya persis sama sedikit diutamakan
                skor *= 1.0 if gd == pref.gender else 0.93
            if pref.awet:
                skor *= 0.85 + 0.15 * _klip((self.awet_jam[i] or 0) / 10)
            if pref.murah:
                skor *= 0.85 + 0.15 * _klip(1 - ((_angka(self.df.at[i, "price_5ml"]) or 0) - 25000) / 15000)
            lengkap = all(sk[k] >= MIN_KOMPONEN for k, w in komp if w >= 0.8)
            item = {"i": i, "skor": skor, "sk": sk, "sit": sit, "sit_detail": sit_detail,
                    "inten": inten, "lengkap": lengkap}
            if self.stok[i] is not None and self.stok[i] <= 0:
                habis.append(item)
            else:
                kandidat.append(item)

        urut = sorted(kandidat, key=lambda x: -x["skor"])
        urut = [x for x in urut if x["skor"] >= MIN_SKOR]
        status = "ok"
        if len([1 for k, w in komp if w >= 0.8]) >= 2 and not longgar:
            lengkap = [x for x in urut if x["lengkap"]]
            if not lengkap:
                # tidak ada yang kuat di semua karakter: tawarkan yang masih memuat jejak semuanya
                jejak = [x for x in urut if all(x["sk"][k] >= 0.15 for k, w in komp if w >= 0.8)]
                if jejak:
                    jejak.sort(key=lambda x: -x["skor"])
                    urut, status = jejak, "lemah"
                    lengkap = jejak
                else:
                    status = "kombinasi_kosong"
            urut = lengkap
        elif not urut:
            status = "kosong"
        if status == "ok" and not urut:
            status = "kosong"
        elif status == "ok" and len([1 for k, w in komp if w >= 0.8]) >= 2 and urut[0]["skor"] < 0.5:
            status = "lemah"   # ada yang mendekati, tapi belum benar-benar memenuhi semua karakter
        hasil = [self._kartu(x["i"], x["skor"], self._alasan(x, pref)) for x in urut[:top_n]]
        habis_top = [self._kartu(x["i"], x["skor"]) for x in sorted(habis, key=lambda x: -x["skor"])[:2]
                     if x["skor"] >= MIN_SKOR]
        return {"status": status, "items": hasil, "habis": habis_top,
                "komponen": [k for k, w in komp if w >= 0.8]}

    # ------------------------------------------------------------------
    # Pertanyaan faktual: harga/stok per produk, urutan, anggaran
    # ------------------------------------------------------------------
    def cari_produk_toko(self, pesan: str) -> Optional[int]:
        """Index produk toko yang disebut user (mengabaikan kata 'harga', 'stok', dst)."""
        from app.extras import KATA_BUANG_NAMA
        bersih = " ".join(w for w in _norm(pesan).split() if w not in KATA_BUANG_NAMA)
        if not bersih:
            return None
        it = self.cari_pembanding(bersih)
        if it and it["sumber"] == "toko":
            return int(it["idx"])
        return None

    def info_harga(self, i: int) -> Dict:
        r = self.df.loc[i]
        harga = {u: int(_angka(r[f"price_{u}"])) for u in UKURAN_JUAL
                 if _angka(r[f"price_{u}"])}
        stok = self.stok[i]
        return {"nama": f"{r['product_name']} ({r['brand']})", "harga": harga, "stok": stok,
                "kartu": self._kartu(i)}

    def kisaran_harga(self) -> Dict:
        h = {u: self.df[f"price_{u}"].dropna() for u in ("1ml", "5ml")}
        return {"min1": int(h["1ml"].min()), "max1": int(h["1ml"].max()),
                "min5": int(h["5ml"].min()), "max5": int(h["5ml"].max())}

    def urut_atribut(self, kunci: str, top_n: int = 5, budget: Optional[int] = None,
                     ukuran: str = "5ml", gender: Optional[str] = None):
        """kunci: murah | mahal | awet | laris. Hanya produk yang stoknya ada. None kalau datanya tidak ada."""
        baris = []
        for i in range(len(self.df)):
            if self.stok[i] is not None and self.stok[i] <= 0:
                continue
            gd = self.df.at[i, "gender"]
            if gender == "Unisex" and gd != "Unisex":
                continue
            if gender in ("Male", "Female") and gd not in (gender, "Unisex"):
                continue
            harga = _angka(self.df.at[i, f"price_{ukuran}"])
            if budget and (harga is None or harga > budget):
                continue
            baris.append(i)
        if kunci == "laris":
            if not any((self.terjual[i] or 0) > 0 for i in baris):
                return None
            baris.sort(key=lambda i: -(self.terjual[i] or 0))
        elif kunci == "awet":
            baris.sort(key=lambda i: (-(self.awet_jam[i] or 0), _angka(self.df.at[i, "price_5ml"]) or 1e9))
        elif kunci == "mahal":
            baris.sort(key=lambda i: -(_angka(self.df.at[i, "price_5ml"]) or 0))
        else:
            baris.sort(key=lambda i: (_angka(self.df.at[i, f"price_{ukuran}"]) or 1e9,
                                      -(self.awet_jam[i] or 0)))
        return [self._kartu(i) for i in baris[:top_n]]

    def _alasan(self, x: Dict, pref: Preferensi) -> str:
        i = x["i"]
        nama = [PROFIL[k]["nama"] if k in PROFIL else k.replace("note:", "")
                for k, s in x["sk"].items() if s >= (0.3 if k in PROFIL else 0.5)]
        acc = ", ".join(t.title() for t, _ in self.akor[i][:3])
        bagian = []
        if nama:
            bagian.append(f"ada nuansa {', '.join(nama[:3])} (accord: {acc})")
        elif acc:
            bagian.append(f"karakter utamanya {acc}")
        if pref.fleksibel and (x["sit"] or 0) >= 0.3:
            bagian.append("karakternya seimbang, kemungkinan aman dipakai dari siang sampai malam")
        else:
            bagian += [SITUASI[sid]["alasan"] for sid, v in sorted(x["sit_detail"].items(), key=lambda a: -a[1])
                       if v >= 0.35][:2]
        if pref.intensitas and (x["inten"] or 0) >= 0.4:
            bagian.append(f"karakternya {INTENSITAS[pref.intensitas]['label']}")
        teks = "; ".join(bagian)
        return (teks[0].upper() + teks[1:]) if teks else ""

    # ------------------------------------------------------------------
    # Product card (hanya data yang benar-benar ada di katalog)
    # ------------------------------------------------------------------
    def _kartu(self, i: int, skor: Optional[float] = None, alasan: Optional[str] = None) -> Dict:
        r = self.df.loc[i]
        harga = {u: int(_angka(r[f"price_{u}"])) for u in UKURAN_JUAL
                 if _angka(r[f"price_{u}"])}
        foto = str(r["image_filename"]).strip()
        pid = int(r["product_id"])
        stok = self.stok[i]
        kartu = {
            "product_id": pid,
            "product_name": str(r["product_name"]),
            "brand": str(r["brand"]),
            "main_accords": str(r["main_accords"]),
            "score": round(float(skor), 2) if skor is not None else None,
            "match_percent": min(99, int(round(float(skor) * 100))) if skor is not None else None,
            "gender": str(r["gender"]) or None,
            "concentration": str(r["concentration"]) or None,
            "top_notes": str(r["top_notes"]) or None,
            "middle_notes": str(r["middle_notes"]) or None,
            "base_notes": str(r["base_notes"]) or None,
            "description": str(r["description"]) or None,
            "longevity": str(r["longevity_display"]) or None,
            "harga": harga or None,
            "harga_mulai": min(harga.values()) if harga else None,
            "image_filename": foto or None,
            "image_url": f"{config.IMAGE_BASE_URL}/{foto}" if (config.IMAGE_BASE_URL and foto) else None,
            "stok_tersedia": None if stok is None else stok > 0,
            "detail_url": config.PRODUCT_URL_TEMPLATE.format(product_id=pid) if config.PRODUCT_URL_TEMPLATE else None,
            "reason": alasan or None,
        }
        return kartu

    # ------------------------------------------------------------------
    # Fitur "yang mirip ...": bandingkan notes parfum (toko atau data pembanding)
    # dengan semua produk toko memakai TF-IDF + cosine similarity
    # ------------------------------------------------------------------
    @staticmethod
    def _teks_notes(baris) -> str:
        return bersihkan_teks(f"{baris['top_notes']} {baris['middle_notes']} {baris['base_notes']}")

    @staticmethod
    def _ringkas(baris, n: int = 2) -> str:
        bagian = []
        for kolom in ("top_notes", "middle_notes", "base_notes"):
            bagian += [x.strip() for x in str(baris[kolom]).split(",") if x.strip()][:n]
        return ", ".join(bagian)

    def _siapkan_pembanding(self):
        self.norm_nama_toko = self.df["product_name"].map(_norm)
        self.norm_brand_toko = self.df["brand"].map(_norm)
        teks_toko = self.df.apply(self._teks_notes, axis=1)
        teks_ref = self.ref.apply(self._teks_notes, axis=1) if len(self.ref) else pd.Series([], dtype=str)

        self.vec_notes = TfidfVectorizer()
        self.vec_notes.fit(pd.concat([teks_toko, teks_ref], ignore_index=True))
        self.mat_toko = self.vec_notes.transform(teks_toko)
        self.teks_toko = list(teks_toko)

        def tok(*teks):
            return {w for w in _norm(" ".join(teks)).split() if w not in STOP_NAMA and len(w) >= 2}

        self.index_nama: List[Dict] = []
        for sumber, frame, teks in (("toko", self.df, teks_toko), ("referensi", self.ref, teks_ref)):
            for i, r in frame.iterrows():
                self.index_nama.append({
                    "sumber": sumber, "idx": i, "brand": r["brand"], "nama": r["product_name"],
                    "norm_nama": _norm(r["product_name"]), "norm_brand": _norm(r["brand"]),
                    "tok": tok(r["brand"], r["product_name"]),
                    "teks": teks.iloc[i], "ringkas": self._ringkas(r),
                    "stok": self.stok[i] if sumber == "toko" else None,
                })

        # kolom "inspirator": parfum desainer yang menginspirasi produk toko. Dipakai sebagai
        # tambahan nama yang bisa dicari ("mirip Bleu de Chanel" -> produk toko yang terinspirasi darinya)
        self.tok_inspirator = [tok(x) if str(x).strip() not in ("", "-") else set()
                               for x in self.df["inspirator"]]
        per_nama: Dict[str, List[int]] = {}
        for i, x in enumerate(self.df["inspirator"]):
            x = str(x).strip()
            if x and x != "-":
                per_nama.setdefault(x, []).append(i)
        for nama_insp, daftar in per_nama.items():
            self.index_nama.append({
                "sumber": "inspirasi", "idx": None, "brand": "", "nama": nama_insp,
                "norm_nama": "__inspirasi__", "norm_brand": "", "tok": tok(nama_insp),
                "teks": " , ".join(self.teks_toko[j] for j in daftar), "ringkas": "",
                "stok": None, "idx_toko": daftar,
            })
        self._vocab_nama = {w for it in self.index_nama for w in it["tok"]}
        self.vocab_toko = {w for it in self.index_nama if it["sumber"] == "toko" for w in it["tok"]}
        self._daftar_nama = sorted(self._vocab_nama)

    def nama_ditebak(self, pesan: str) -> str:
        """Frasa nama parfum yang Mincy tangkap dari kalimat (untuk ditampilkan kalau tidak ketemu)."""
        return " ".join(k for k in _norm(pesan).split() if k not in KATA_BANTU and k not in FILLER_NAMA)

    def cari_pembanding(self, pesan: str) -> Optional[Dict]:
        """Cari parfum yang disebut user (produk toko, data pembanding, atau kolom inspirator).
        Pencocokan berbasis kata, jadi 'bleu de chanel' tetap ketemu walau di data ditulis
        'Chanel Bleu de Chanel Eau de Parfum' dan toleran salah ketik kecil."""
        mentah = [k for k in _norm(pesan).split()
                  if k not in KATA_BANTU and k not in FILLER_NAMA and k not in STOP_NAMA and len(k) >= 2]
        q = []
        for k in mentah:
            if k in self._vocab_nama:
                q.append(k)
            elif len(k) >= 4:
                dekat = difflib.get_close_matches(k, self._daftar_nama, n=1, cutoff=0.85)
                if dekat:
                    q.append(dekat[0])
        q = set(q)
        if not q:
            return None
        umum = set(KATA_PROFIL) | self.vocab_notes | KATA_KUAT | KATA_RINGAN
        if len(q) == 1 and next(iter(q)) in umum:   # "mirip vanilla" bukan nama parfum
            return None

        kandidat = []
        for it in self.index_nama:
            tk = it["tok"]
            if not tk or not q <= tk:
                continue
            if it["sumber"] != "inspirasi" and q <= {w for w in _norm(it["brand"]).split()}:
                continue   # user hanya menyebut brand (mis. "chanel"), bukan nama parfum
            presisi = len(q) / len(tk)
            if presisi < 0.5:
                continue
            prioritas = {"toko": 0, "referensi": 1, "inspirasi": 2}[it["sumber"]]
            kandidat.append((-presisi, prioritas, it))
        if not kandidat:
            return None
        kandidat.sort(key=lambda x: (x[0], x[1]))
        # kalau cuma satu kata dan cocok ke banyak parfum berbeda, terlalu ambigu
        if len(q) == 1 and len({k[2]["nama"] for k in kandidat if k[0] == kandidat[0][0]}) > 5:
            return None
        skor_terbaik = kandidat[0][0]
        setara = [it for sk, _, it in kandidat if sk == skor_terbaik]
        teks_pesan = f" {_norm(pesan)} "
        for it in setara:   # utamakan yang brand-nya ikut disebut
            if it["norm_brand"] and f" {it['norm_brand']} " in teks_pesan:
                return it
        return setara[0]

    @staticmethod
    def _vek_accord(daftar) -> Dict[str, float]:
        v: Dict[str, float] = {}
        for j, t in enumerate(daftar[:5]):
            v[t] = max(v.get(t, 0), BOBOT_POSISI[min(j, 4)])
        return v

    @staticmethod
    def _cos(a: Dict[str, float], b: Dict[str, float]) -> float:
        if not a or not b:
            return 0.0
        dot = sum(w * b.get(k, 0) for k, w in a.items())
        na = sum(w * w for w in a.values()) ** 0.5
        nb = sum(w * w for w in b.values()) ** 0.5
        return dot / (na * nb) if na and nb else 0.0

    def _accord_item(self, item: Dict) -> Dict[str, float]:
        """Accord utama parfum pembanding (toko, referensi, atau gabungan produk terinspirasi)."""
        if item["sumber"] == "toko":
            return self._vek_accord([t for t, _ in self.akor[item["idx"]]])
        if item["sumber"] == "referensi" and "main_accords" in self.ref.columns:
            teks = str(self.ref.at[item["idx"], "main_accords"])
            return self._vek_accord([x.strip().lower() for x in teks.split(",") if x.strip()])
        if item["sumber"] == "inspirasi":
            gab: Dict[str, float] = {}
            for j in item.get("idx_toko", []):
                for t, w in self._vek_accord([a for a, _ in self.akor[j]]).items():
                    gab[t] = max(gab.get(t, 0), w)
            return gab
        return {}

    def mirip(self, item: Dict, top_n: int = 5) -> List[Dict]:
        vek = self.vec_notes.transform([item["teks"]])
        sim = cosine_similarity(vek, self.mat_toko).ravel() if vek.nnz else pd.Series([0.0] * len(self.df)).values
        # gabungkan kemiripan notes (60%) dengan kemiripan accord utama (40%) supaya persentasenya lebih bermakna
        acc_asal = self._accord_item(item)
        if acc_asal:
            acc = [self._cos(acc_asal, self._vek_accord([t for t, _ in self.akor[j]])) for j in range(len(self.df))]
            sim = 0.6 * sim + 0.4 * pd.Series(acc).values
        sama = (self.norm_nama_toko == item["norm_nama"]) & (self.norm_brand_toko == item["norm_brand"])
        sim[sama.values] = 0.0
        # produk toko yang memang terinspirasi dari parfum ini diutamakan
        terinspirasi = set()
        if item["sumber"] != "toko":
            terinspirasi = {j for j, tk in enumerate(self.tok_inspirator) if tk and item["tok"] and item["tok"] <= tk}
            for j in terinspirasi:
                sim[j] = max(sim[j], 0.95)
        for j, st in enumerate(self.stok):   # produk yang stoknya habis tidak ditawarkan
            if st is not None and st <= 0:
                sim[j] = 0.0
        asal = set(item["teks"].replace(",", " ").split())
        urut = pd.Series(sim).sort_values(ascending=False, kind="stable").head(top_n).index
        hasil = []
        for idx in urut:
            if sim[idx] <= 0:
                continue
            if idx in terinspirasi:
                alasan = f"Terinspirasi dari {self.df.at[idx, 'inspirator']}"
            else:
                sama_notes = [w for w in dict.fromkeys(self.teks_toko[idx].replace(",", " ").split())
                              if w in asal and len(w) >= 3 and w not in {"the", "and", "accord"}]
                alasan = f"Notes yang sama: {', '.join(sama_notes[:4])}" if sama_notes else None
            hasil.append(self._kartu(idx, float(sim[idx]), alasan))
        return hasil

    # ------------------------------------------------------------------
    # Brand
    # ------------------------------------------------------------------
    def deteksi_brand(self, pesan: str) -> List[str]:
        """Mengenali nama brand di pesan, termasuk kalau salah ketik (mis. 'myknos' -> Mykonos)."""
        norm = _norm(pesan)
        teks = f" {norm} "
        ketemu = [b for alias, b in self.brand_alias.items() if f" {alias} " in teks]
        if ketemu:
            return list(dict.fromkeys(ketemu))

        # toleransi salah ketik: kata yang bukan kata umum dicocokkan ke nama brand yang mirip
        umum = (set(KATA_PROFIL) | KATA_BANTU | EKSPLISIT | SAPAAN_KATA | STOP_NOTES | GANTI
                | KATA_KUAT | KATA_RINGAN | self.vocab_notes
                | {w for s in SITUASI.values() for k in s["kata"] for w in k.split()}
                | {w for ws in KATA_GENDER.values() for w in ws})
        satu = {a: b for a, b in self.brand_alias.items() if " " not in a}
        dua = {a: b for a, b in self.brand_alias.items() if " " in a}
        kata = norm.split()
        hasil = []
        for i, k in enumerate(kata):
            if len(k) >= 4 and k not in umum:
                dekat = difflib.get_close_matches(k, list(satu), n=1, cutoff=0.8)
                if dekat:
                    hasil.append(satu[dekat[0]])
            if dua and i + 1 < len(kata):
                dekat = difflib.get_close_matches(f"{k} {kata[i + 1]}", list(dua), n=1, cutoff=0.85)
                if dekat:
                    hasil.append(dua[dekat[0]])
        return list(dict.fromkeys(hasil))

    def daftar_brand(self) -> List[tuple]:
        hitung = self.df["brand"].value_counts()
        return [(b, int(n)) for b, n in hitung.items()]

    def produk_brand(self, brands: List[str]) -> List[Dict]:
        return [self._kartu(i) for i in self.df.index[self.df["brand"].isin(brands)]]