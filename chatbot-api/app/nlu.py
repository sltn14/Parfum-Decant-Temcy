"""Memahami maksud user: aroma, situasi, intensitas, gender, negasi, dan perintah percakapan."""
import re
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Set

from app.profiles import (FLEKSIBEL_KATA, KAMUS_TERJEMAHAN, KATA_GENDER, KATA_KUAT, KATA_PROFIL,
                          KATA_RINGAN, PROFIL, SITUASI)

NEG = {"tidak", "jangan", "bukan", "tanpa", "kurang", "anti"}
BATAS_KLAUSA = {"tapi", "dan", "atau", "tetapi", "namun", "lalu", "terus", "aku", "saya", "gue", "gw",
                "kalau", "kalo"}
SLANG = {"nggak": "tidak", "ngga": "tidak", "gak": "tidak", "ga": "tidak", "gk": "tidak", "enggak": "tidak",
         "engga": "tidak", "tdk": "tidak", "nggk": "tidak", "ogah": "tidak", "gausah": "jangan", "jgn": "jangan"}
EKSPLISIT = {"rekomendasi", "rekomendasikan", "rekomen", "cariin", "carikan", "cari", "saran", "sarankan",
             "tunjukin", "tunjukkan", "tampilkan", "kasih", "kasi", "pilihin", "pilihkan", "butuh", "mau",
             "pengen", "ingin", "minta", "ada", "tolong"}
GANTI = {"ganti", "ubah", "mending", "maksudku", "batal", "eh", "salah"}
RESET = ["mulai ulang", "reset", "dari awal", "lupakan semua", "ulangi"]
SAPAAN_KATA = {"halo", "hai", "hi", "hello", "hallo", "pagi", "siang", "sore", "malam", "p", "test", "tes",
               "kak", "min", "mincy", "selamat", "assalamualaikum", "permisi", "hey", "hei", "kakak"}
STOP_NOTES = {"yang", "dari", "dengan", "untuk", "aroma", "wangi", "parfum", "parfume", "tapi", "juga",
              "lagi", "banget", "agak", "sedikit", "kasih", "buat", "dong", "deh", "nih", "kok", "sama",
              "notes", "note", "base", "top", "middle", "accord", "accords", "oke", "okay"}


@dataclass
class Parsed:
    profil: Dict[str, float] = field(default_factory=dict)
    notes: List[str] = field(default_factory=list)
    neg: Dict[str, float] = field(default_factory=dict)
    situasi: List[str] = field(default_factory=list)
    fleksibel: bool = False
    intensitas: Optional[str] = None
    gender: Optional[str] = None
    level: Optional[str] = None
    eksplisit: bool = False
    ganti: bool = False
    reset: bool = False
    sapaan: bool = False
    token: List[str] = field(default_factory=list)

    @property
    def ada_preferensi(self) -> bool:
        return bool(self.profil or self.notes or self.neg or self.situasi or self.fleksibel
                    or self.intensitas or self.gender)


@dataclass
class Preferensi:
    """Preferensi yang diingat selama satu sesi."""
    profil: Dict[str, float] = field(default_factory=dict)
    notes: List[str] = field(default_factory=list)
    neg: Dict[str, float] = field(default_factory=dict)
    situasi: List[str] = field(default_factory=list)
    fleksibel: bool = False
    intensitas: Optional[str] = None
    gender: Optional[str] = None
    level: Optional[str] = None
    brands: List[str] = field(default_factory=list)
    awet: bool = False                 # "yang tahan lama"
    murah: bool = False                # "yang murah / hemat"
    budget: Optional[int] = None       # batas harga (Rp) untuk ukuran `ukuran`
    ukuran: str = "5ml"

    def jumlah(self) -> int:
        return (len(self.profil) + len(self.notes) + len(self.situasi) + int(self.fleksibel)
                + int(bool(self.intensitas)) + int(bool(self.gender)))

    def kosong(self) -> bool:
        return self.jumlah() == 0 and not self.neg and not self.brands

    def gabung(self, p: Parsed):
        if p.ganti:  # user mengubah preferensi: yang baru menggantikan yang lama
            if p.profil or p.notes:
                self.profil, self.notes = {}, []
            if p.situasi or p.fleksibel:
                self.situasi, self.fleksibel = [], False
            if p.intensitas:
                self.intensitas = None
        for k, w in p.profil.items():
            self.profil[k] = max(self.profil.get(k, 0), w)
            self.neg.pop(k, None)
        for n in p.notes:
            if n not in self.notes:
                self.notes.append(n)
        for k, s in p.neg.items():
            self.neg[k] = max(self.neg.get(k, 0), s)
            self.profil.pop(k, None)
        for s in p.situasi:
            if s not in self.situasi:
                self.situasi.append(s)
        self.fleksibel = self.fleksibel or p.fleksibel
        self.intensitas = p.intensitas or self.intensitas
        self.gender = p.gender or self.gender
        self.level = p.level or self.level

    def tambah(self, tambah: Dict):
        """Menerapkan pilihan dari pertanyaan lanjutan."""
        for k, w in tambah.get("profil", {}).items():
            self.profil[k] = max(self.profil.get(k, 0), w)
        for s in tambah.get("situasi", []):
            if s not in self.situasi:
                self.situasi.append(s)
        self.intensitas = tambah.get("intensitas") or self.intensitas

    def ringkas(self) -> Dict:
        return {
            "aroma": [PROFIL[k]["nama"] for k in self.profil] + list(self.notes),
            "situasi": ["semua situasi"] if self.fleksibel else [SITUASI[s]["label"] for s in self.situasi],
            "intensitas": self.intensitas,
            "hindari": [PROFIL[k]["nama"] if k in PROFIL else k.replace("note:", "") for k in self.neg],
            "gender": self.gender,
            "brand": list(self.brands),
            "tahan_lama": self.awet,
            "anggaran": self.budget,
        }


def _normalisasi(pesan: str) -> List[str]:
    t = pesan.lower()
    t = re.sub(r"selamat (pagi|siang|sore|malam)", " ", t)
    t = re.sub(r"[^a-z0-9\s]", " ", t)
    t = re.sub(r"\s+", " ", t)
    for k in sorted((k for k in KAMUS_TERJEMAHAN if " " in k), key=len, reverse=True):
        t = t.replace(k, KAMUS_TERJEMAHAN[k])
    return [SLANG.get(x, x) for x in t.split()]


def _negasi(tok: List[str], i: int) -> float:
    """0 = tidak dinegasi, 1 = ditolak tegas, 0.5 = 'tidak terlalu ...'."""
    terlalu = False
    for j in range(i - 1, max(-1, i - 6), -1):
        if tok[j] in BATAS_KLAUSA:
            return 0.0
        if tok[j] == "terlalu":
            terlalu = True
        if tok[j] in NEG:
            return 0.5 if (terlalu or tok[j] == "kurang") else 1.0
    return 0.0


def parse(pesan: str, vocab_notes: Set[str]) -> Parsed:
    tok = _normalisasi(pesan)
    teks = " " + " ".join(tok) + " "
    p = Parsed(token=tok)

    p.reset = any(f" {k} " in teks for k in RESET)
    p.sapaan = bool(tok) and all(x in SAPAAN_KATA for x in tok)
    p.ganti = bool(set(tok) & GANTI) or " tidak jadi " in teks
    p.eksplisit = bool(set(tok) & EKSPLISIT)

    # aroma, gaya, note spesifik (+ negasi)
    for i, tk in enumerate(tok):
        t2 = KAMUS_TERJEMAHAN.get(tk, tk)
        nama = KATA_PROFIL.get(tk) or KATA_PROFIL.get(t2)
        neg = _negasi(tok, i)
        if nama:
            if neg:
                p.neg[nama] = max(p.neg.get(nama, 0), neg)
            else:
                p.profil[nama] = 1.0
        elif (t2 in vocab_notes and len(t2) >= 4 and t2 not in STOP_NOTES
              and tk not in KATA_KUAT and tk not in KATA_RINGAN):
            if neg:
                p.neg["note:" + t2] = max(p.neg.get("note:" + t2, 0), neg)
            elif t2 not in p.notes:
                p.notes.append(t2)

    # intensitas
    for i, tk in enumerate(tok):
        if tk in KATA_KUAT or tk in KATA_RINGAN:
            kuat = tk in KATA_KUAT
            if _negasi(tok, i):
                kuat = not kuat
            p.intensitas = "kuat" if kuat else "ringan"

    # situasi
    for sid, s in SITUASI.items():
        for k in s["kata"]:
            if f" {k} " in teks:
                idx = teks.index(f" {k} ")
                before = teks[:idx].split()
                if not (before and before[-1] in NEG):
                    p.situasi.append(sid)
                break
    p.fleksibel = any(f" {k} " in teks for k in FLEKSIBEL_KATA) or len(set(p.situasi)) >= 3
    p.situasi = list(dict.fromkeys(p.situasi))

    # gender
    for g, kata in KATA_GENDER.items():
        if any(k in tok for k in kata):
            p.gender = g

    # level notes ("di base notes")
    for lv, kata in (("top", ["top", "atas"]), ("middle", ["middle", "tengah"]), ("base", ["base", "dasar", "bawah"])):
        if any(k in tok for k in kata) and ("notes" in tok or "note" in tok or tok == [kata[0]]):
            p.level = lv
    return p