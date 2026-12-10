"""State percakapan per session_id. Persona: Mincy, konsultan parfum yang santai, panggil user 'kak'."""
import threading
import time
from typing import Dict, List, Optional, Tuple

from app import extras
from app.nlu import Parsed, Preferensi, parse
from app.profiles import KLARIFIKASI, KLARIFIKASI_SITUASI, PROFIL, SITUASI
from app.recommender import Recommender, _norm, rupiah

TRIGGER_MIRIP = {"mirip", "miripin", "serupa", "kayak", "kaya", "seperti", "setara", "dupe",
                 "clone", "alternatif", "pengganti", "semacam", "sejenis"}
MINTA_LAGI = {"lain", "lainnya", "lagi", "selain"}
URUTAN = {"1": 0, "satu": 0, "pertama": 0, "a": 0, "2": 1, "dua": 1, "kedua": 1, "b": 1, "3": 2, "tiga": 2,
          "ketiga": 2, "c": 2}

BANTUAN = ("Coba ceritain wangi yang kamu suka (misal: fresh, manis, woody, vanilla), mau dipakai buat apa "
           "(outdoor, indoor, siang, malam), atau sebut nama brand-nya ya kak. Mau lihat brand yang ada? Ketik 'brand' aja.")

INTRO = [
    "Wah, untuk {frasa}, {ada} nih kak:",
    "Siap kak! Kalau cari {frasa}, {ada}:",
    "Nah, ini dia kak! Untuk {frasa}, {ada}:",
]
PENUTUP = [
    "Detail lengkapnya ada di kartu produk di bawah ya! Mau Mincy persempit? Misalnya lebih ringan atau lebih manis.",
    "Cek kartu produknya di bawah ya kak! Kalau belum ada yang pas, bilang aja, nanti Mincy carikan yang lain.",
    "Langsung cek kartu produknya di bawah ya! Mau yang lebih pekat atau buat situasi lain? Tinggal bilang ya kak!",
]
CATATAN_SITUASI = "(Cocoknya berdasarkan karakter aroma ya kak, di kulit tiap orang bisa beda.)"


class SesiChat:
    """Satu percakapan dengan satu user."""

    def __init__(self, recommender: Recommender):
        self.recommender = recommender
        self.pref = Preferensi()
        self.pending: Optional[Dict] = None
        self.sudah_tanya = False
        self.ditampilkan = set()
        self.turn = 0
        self.intent = None   # diisi oleh main.py (IntentClassifier)
        self.konteks_mirip = None      # parfum pembanding terakhir ("mirip X")
        self.lock = threading.Lock()   # satu sesi diproses satu per satu

    # ------------------------------------------------------------------ util
    def _balas(self, teks: str, rekomendasi=None, saran: Optional[List[str]] = None) -> Dict:
        ring = self.pref.ringkas()
        ring = ring if any(ring.values()) else None
        return {"reply": teks, "recommendations": rekomendasi, "suggestions": saran, "preferences": ring}

    @staticmethod
    def _nama(k: str) -> str:
        return PROFIL[k]["nama"] if k in PROFIL else k.replace("note:", "")

    def _frasa(self) -> str:
        """Frasa singkat preferensi, mis. 'parfum manis dan cocok untuk malam hari'."""
        p, bagian = self.pref, [PROFIL[k]["nama"] for k in self.pref.profil] + list(self.pref.notes)
        if p.fleksibel:
            bagian.append("cocok untuk semua situasi")
        elif p.situasi:
            bagian.append("cocok untuk " + " dan ".join(SITUASI[s]["label"] for s in p.situasi))
        if p.intensitas:
            bagian.append("tidak terlalu menyengat" if p.intensitas == "ringan" else "lebih pekat")
        if p.awet:
            bagian.append("tahan lama")
        if p.gender in ("Male", "Female"):
            bagian.append("untuk " + ("cowok" if p.gender == "Male" else "cewek") + " (termasuk unisex)")
        elif p.gender == "Unisex":
            bagian.append("unisex")
        if p.budget:
            bagian.append(f"harga {p.ukuran} maksimal {rupiah(p.budget)}")
        for k, kuat in p.neg.items():
            bagian.append(("tanpa " if kuat >= 1 else "tidak terlalu ") + self._nama(k))
        if not bagian:
            return "parfum yang kamu cari"
        if bagian[0].startswith(("cocok", "tidak", "tanpa", "lebih")):
            return "parfum yang " + " dan ".join(bagian)
        return "parfum " + " dan ".join(bagian)

    @staticmethod
    def _daftar(items: List[Dict], persen: bool = True) -> str:
        """Daftar produk ke bawah, mis. '1. Invade - kemiripan 62%'. Detail lengkap ada di product card."""
        baris = []
        for i, h in enumerate(items, 1):
            ket = f" - kemiripan {h['match_percent']}%" if persen and h.get("match_percent") is not None else ""
            baris.append(f"{i}. {h['product_name']}{ket}")
        return "\n".join(baris)

    @staticmethod
    def _asal(items: List[Dict]) -> str:
        brands = list(dict.fromkeys(h["brand"] for h in items))
        return f"ada dari {brands[0]}" if len(brands) == 1 else "Mincy punya beberapa pilihan"

    # --------------------------------------------------------------- utama
    def proses_pesan(self, pesan: str) -> Dict:
        rec = self.recommender
        self.turn += 1
        P = parse(pesan, rec.vocab_notes)
        kata = set(P.token)

        if P.reset:
            self.pref, self.pending, self.sudah_tanya, self.ditampilkan = Preferensi(), None, False, set()
            return self._balas("Siap kak, Mincy mulai dari awal ya! Kamu lagi nyari parfum yang kayak gimana?",
                               saran=["Fresh", "Manis", "Buat malam", "Buat kuliah/kerja"])

        if self.pending:
            jawaban = self._jawab_pending(P)
            if jawaban:
                return jawaban

        ekstra = self._ekstra(pesan, P, kata)
        if ekstra:
            return ekstra

        # --- klasifikasi intent (NLP) ---
        intent, prob = self.intent.prediksi(pesan) if self.intent else ("tidak_yakin", 0.0)

        if intent == "di_luar_topik" and prob >= 0.6 and not P.ada_preferensi \
                and not rec.deteksi_brand(pesan):
            return self._balas("Maaf kak, Mincy cuma bisa bantu soal parfum di Decant Temcy ya. "
                               "Kamu lagi nyari parfum yang kayak gimana?",
                               saran=["Fresh", "Manis", "Buat malam", "Buat kuliah/kerja"])
        if intent == "terima_kasih" and not P.ada_preferensi:
            return self._balas("Sama-sama kak! Kalau mau cari parfum lain, tinggal bilang Mincy ya.")
        if intent == "sapaan" and not P.ada_preferensi:
            return self._balas(f"Halo kak! Mincy di sini, siap bantuin kamu cari parfum yang pas. {BANTUAN}",
                               saran=["Fresh", "Manis", "Buat malam", "Buat kuliah/kerja"])

        # "yang mirip X"
        if kata & TRIGGER_MIRIP:
            item = rec.cari_pembanding(pesan)
            if item:
                return self._mirip(item)
            if not P.ada_preferensi and not rec.deteksi_brand(pesan):
                tebak = rec.nama_ditebak(pesan)
                kecil = {"de", "du", "la", "le", "of", "the", "and"}
                nama = " ".join(w if w in kecil else w.capitalize() for w in tebak.split())
                self.sudah_tanya = True   # jawaban berikutnya (deskripsi wangi) langsung dicarikan
                awal = (f"Yah, kami belum punya {nama} nih kak." if nama
                        else "Yah, Mincy belum tahu parfum yang kamu maksud nih kak.")
                return self._balas(f"{awal} Mungkin kamu bisa deskripsiin wangi atau notes yang dimaksud ya "
                                   "(misalnya segar citrus, woody, atau manis vanilla), nanti Mincy "
                                   "rekomendasikan produk yang ada di katalog kami!",
                                   saran=["Segar citrus", "Woody", "Manis vanilla", "Buat malam"])

        brands = rec.deteksi_brand(pesan)
        if not P.ada_preferensi and not brands and kata & {"brand", "merk", "merek"}:
            daftar = ", ".join(f"{b} ({n})" for b, n in rec.daftar_brand())
            return self._balas(f"Ini brand yang ada di Decant Temcy kak: {daftar}.\n"
                               "Kamu mau Mincy bantu pilihin dari brand yang mana?")
        if {"brand", "merk"} & kata and kata & {"lain", "semua"}:
            self.pref.brands = []

        if brands:
            self.pref.brands = brands
        self.pref.gabung(P)
        punya = self.pref.jumlah() > 0

        # tidak ada preferensi baru di pesan ini
        if not P.ada_preferensi:
            if punya and (P.level or kata & MINTA_LAGI or P.eksplisit):
                return self._cari(lagi=bool(kata & MINTA_LAGI))
            if brands:
                return self._daftar_brand(brands)
            if P.sapaan:
                return self._balas(f"Halo kak! Mincy di sini, siap bantuin kamu cari parfum yang pas. {BANTUAN}",
                                   saran=["Fresh", "Manis", "Buat malam", "Buat kuliah/kerja"])
            if P.eksplisit or kata & extras.KONTEKS_PARFUM:
                return self._tanya_terbuka("minta" if P.eksplisit else "awal")
            return self._balas(f"Hmm, Mincy belum nangkep maksud kamu nih kak. {BANTUAN}",
                               saran=["Fresh", "Manis", "Buat malam", "Cek harga"])

        # ada preferensi baru: perlu bertanya lagi atau langsung cari?
        p = self.pref
        if not (p.profil or p.notes or p.situasi or p.fleksibel):
            return self._tanya_terbuka("lanjut")   # baru tahu intensitas/gender/hindari saja
        jelas = (P.eksplisit or P.situasi or P.fleksibel or p.jumlah() >= 2 or self.sudah_tanya
                 or P.level or bool(p.notes) or bool(p.budget) or p.awet or p.murah)
        if not jelas and len(p.profil) == 1:
            return self._tanya_klarifikasi(next(iter(p.profil)))
        return self._cari()

    # ------------------------------------------------------------ penguat
    def _ekstra(self, pesan: str, P: Parsed, kata: set) -> Optional[Dict]:
        """Hal-hal yang harus dijawab jujur dan tepat: identitas, di luar topik, harga/stok, urutan,
        anggaran, brand yang belum ada, dan wangi yang tidak dikenal."""
        rec = self.recommender
        norm = _norm(pesan)
        saran_awal = ["Fresh", "Manis", "Buat malam", "Cek harga"]

        if extras.tanya_identitas(P.token):
            return self._balas("Aku Mincy, asisten parfum Decant Temcy kak. Tugasku bantu kamu memilih parfum "
                               "decant dari katalog kami, cek harga, dan stok. Kamu lagi cari wangi yang kayak gimana?",
                               saran=saran_awal)

        if (kata & extras.TERIMA_KASIH or {"terima", "kasih"} <= kata) and not P.ada_preferensi:
            return self._balas("Sama-sama kak! Kalau mau cari parfum lain, tinggal bilang Mincy ya.")

        if not P.ada_preferensi:
            jawab_faq = extras.faq(P.token)
            if jawab_faq:
                return self._balas(jawab_faq + " Mau Mincy carikan parfum yang cocok?", saran=saran_awal)

        topik = extras.luar_topik(P.token)
        if topik == "curhat":
            return self._balas("Wah, semoga harimu cepat membaik ya kak. Mincy cuma bisa bantu soal parfum di "
                               "Decant Temcy, tapi kalau mau, Mincy carikan wangi yang menenangkan.",
                               saran=["Wangi menenangkan", "Fresh", "Manis"])
        if topik == "umum":
            return self._balas("Maaf kak, Mincy cuma bisa bantu soal parfum di Decant Temcy ya. "
                               "Kamu lagi nyari parfum yang kayak gimana?", saran=saran_awal)

        brands = rec.deteksi_brand(pesan)

        # brand terkenal yang belum ada di katalog
        if not brands and not (kata & extras.TRIGGER_MIRIP_KATA):
            luar = extras.brand_luar(norm, {_norm(b) for b in rec.df["brand"].dropna().unique()})
            if luar:
                daftar = ", ".join(b for b, _ in rec.daftar_brand())
                return self._balas(f"Maaf kak, {luar.title()} belum ada di katalog Decant Temcy. Brand yang tersedia: "
                                   f"{daftar}. Atau bilang \"mirip {luar.title()}\", nanti Mincy carikan yang wanginya "
                                   "paling mendekati.", saran=[f"Mirip {luar.title()}", "Fresh", "Manis"])

        # harga / stok
        if kata & (extras.KATA_HARGA | extras.KATA_STOK) and not P.ada_preferensi:
            i = rec.cari_produk_toko(pesan)
            if i is not None:
                return self._jawab_harga_stok(i, kata)
            if kata & {"berapa", "harga", "price", "hrg", "brp"} and not brands:
                k = rec.kisaran_harga()
                return self._balas(
                    f"Harga di Decant Temcy mulai {rupiah(k['min1'])} per 1 ml, dan untuk 5 ml sekitar "
                    f"{rupiah(k['min5'])} sampai {rupiah(k['max5'])}. Sebut nama parfumnya, nanti Mincy cek "
                    "harga dan stok yang pasti.", saran=["Yang termurah", "Yang paling awet"])

        # anggaran
        budget, ukuran = extras.parse_anggaran(pesan)
        if budget:
            self.pref.budget, self.pref.ukuran = budget, ukuran
        if kata & {"tanpa", "hapus", "lepas"} and kata & {"budget", "anggaran"}:
            self.pref.budget = None
        if kata & extras.KATA_AWET and ("tahan" in kata or "awet" in kata or "terawet" in kata
                                         or "bertahan" in kata or "longlasting" in kata):
            self.pref.awet = True
        if kata & extras.KATA_MURAH - {"pelajar", "mahasiswa"}:
            self.pref.murah = True

        sedang_cari = P.ada_preferensi or brands
        # "yang lebih murah" setelah daftar "mirip X" -> tetap di konteks pembanding itu
        if self.konteks_mirip and not sedang_cari and self.pref.jumlah() == 0 and \
                kata & (extras.KATA_MURAH - {"pelajar", "mahasiswa"}):
            return self._mirip(self.konteks_mirip, murah=True)
        # daftar berdasar atribut ("yang termurah", "paling awet", "terlaris") bila tidak ada selera aroma
        if not sedang_cari and self.pref.jumlah() == 0:
            kunci = ("laris" if kata & extras.KATA_LARIS - {"banyak", "best"} else
                     "murah" if kata & extras.KATA_MURAH or budget else
                     "mahal" if kata & extras.KATA_MAHAL else
                     "awet" if self.pref.awet else None)
            if kunci:
                return self._urutan(kunci)

        # preferensi lama + anggaran/tahan lama/murah yang baru -> cari ulang
        if (budget or self.pref.awet or self.pref.murah) and not P.ada_preferensi and not brands \
                and self.pref.jumlah() > 0:
            return self._cari(lagi=False)

        # wangi yang tidak dikenal ("wangi durian")
        if not P.ada_preferensi and not brands:
            dikenal = set(rec.vocab_notes) | rec.vocab_toko | extras.AMBANG_PASIF
            asing = extras.wangi_asing(P.token, dikenal)
            if asing:
                self.sudah_tanya = True
                return self._balas(
                    f"Mincy belum nemu parfum dengan wangi {asing} di katalog kami kak. Coba ceritain karakter "
                    "lain yang kamu suka (misalnya segar, manis, woody, atau floral), nanti Mincy carikan yang "
                    "paling dekat.", saran=["Fresh", "Manis", "Woody", "Floral"])
        return None

    def _jawab_harga_stok(self, i: int, kata: set) -> Dict:
        info = self.recommender.info_harga(i)
        harga = ", ".join(f"{u} {rupiah(v)}" for u, v in info["harga"].items()) or "harga belum tersedia"
        stok = info["stok"]
        if stok is None:
            status = "Stoknya belum tercatat, cek langsung di kartu produk ya."
        elif stok <= 0:
            status = "Sayangnya stoknya lagi habis kak."
        elif stok < 10:
            status = "Stoknya tinggal sedikit, jadi sebaiknya segera."
        else:
            status = "Stoknya tersedia."
        awal = "Stok" if kata & extras.KATA_STOK and not kata & extras.KATA_HARGA else "Harga"
        return self._balas(f"{awal} {info['nama']}: {harga}. {status}", [info["kartu"]],
                           saran=["Yang mirip ini", "Yang termurah"])

    def _urutan(self, kunci: str) -> Dict:
        p = self.pref
        items = self.recommender.urut_atribut(kunci, 5, p.budget, p.ukuran, p.gender)
        judul = {"murah": "paling terjangkau", "mahal": "paling premium", "awet": "paling tahan lama",
                 "laris": "paling laris"}[kunci]
        if items is None:
            return self._balas("Data penjualan belum tersedia kak, jadi Mincy belum bisa urutkan yang terlaris. "
                               "Mau Mincy carikan yang paling tahan lama atau paling terjangkau?",
                               saran=["Yang termurah", "Yang paling awet"])
        if not items:
            murah = self.recommender.df[f"price_{p.ukuran}"].min()
            info = f" (yang termurah {p.ukuran} saat ini {rupiah(murah)})" if murah == murah else ""
            self.pref.budget = None
            return self._balas(f"Belum ada parfum yang masuk anggaran itu kak{info}. Coba naikkan batas "
                               "harganya, atau sebut ukuran lain (misalnya 2 ml atau 3 ml).",
                               saran=["Yang termurah"])
        self._catat(items)
        batas = f" dengan harga {p.ukuran} maksimal {rupiah(p.budget)}" if p.budget else ""
        sertakan = "\n".join(f"{n}. {h['product_name']} - mulai {rupiah(h['harga_mulai'])}"
                              for n, h in enumerate(items, 1)) if kunci != "awet" else \
            "\n".join(f"{n}. {h['product_name']} - {h['longevity'] or 'ketahanan tinggi'}"
                       for n, h in enumerate(items, 1))
        return self._balas(f"Ini pilihan yang {judul}{batas} kak:\n{sertakan}\n\nCek kartunya di bawah ya! "
                           "Mau Mincy persempit sesuai aroma atau situasi?", items,
                           saran=["Fresh", "Manis", "Buat malam"])

    # -------------------------------------------------------------- pertanyaan
    def _tanya_klarifikasi(self, fam: str) -> Dict:
        opsi = KLARIFIKASI.get(fam)
        if not opsi:
            return self._tanya_terbuka("lanjut")
        self.sudah_tanya = True
        self.pending = {"jenis": "klarifikasi", "opsi": opsi}
        label = [o["label"] for o in opsi]
        return self._balas(
            f"Wah, kalau kamu suka aroma {PROFIL[fam]['nama']}, Mincy bisa bantu carikan yang cocok! "
            f"Kamu lebih suka {', '.join(label[:-1])}, atau {label[-1]}?", saran=label)

    def _tanya_terbuka(self, mode: str = "awal") -> Dict:
        self.sudah_tanya = True
        self.pending = {"jenis": "situasi", "opsi": KLARIFIKASI_SITUASI}
        buka = {"awal": "Hai kak! Biar Mincy bisa bantu, ",
                "minta": "Siap kak, Mincy bantu carikan! Biar rekomendasinya pas, ",
                "lanjut": "Oke kak, Mincy catat ya! Biar makin pas, "}[mode]
        return self._balas(
            buka + "kamu biasanya pakai parfum buat aktivitas apa, atau suka aroma yang kayak gimana "
                   "(fresh, manis, woody, floral, dll)?",
            saran=[o["label"] for o in KLARIFIKASI_SITUASI] + ["Semua situasi"])

    def _jawab_pending(self, P: Parsed) -> Optional[Dict]:
        pend, kata = self.pending, set(P.token)
        self.pending = None
        if pend["jenis"] == "dominan":
            fams = pend["fams"]
            if kata & {"keduanya", "semuanya", "tetap"} or {"dua", "duanya"} <= kata:
                return self._cari(longgar=True, catatan="Oke kak, ini yang paling mendekati semua karakter itu:")
            urutan = next((URUTAN[k] for k in P.token if k in URUTAN and URUTAN[k] < len(fams)), None)
            if urutan is not None:
                pilih = fams[urutan]
            else:
                sebut = [f for f in fams if f in P.profil or kata & set(PROFIL[f]["kata"])]
                pilih = sebut[0] if len(sebut) == 1 else None
            if pilih:
                lain = [f for f in fams if f != pilih]
                for f in fams:
                    self.pref.profil[f] = 1.0 if f == pilih else 0.45
                nama_lain = " & ".join(PROFIL[f]["nama"] for f in lain)
                return self._cari(
                    longgar=True,
                    catatan=f"Siap! Mincy fokus ke {PROFIL[pilih]['nama']} dengan sedikit sentuhan {nama_lain}, ya.",
                    tambahan=f"Nuansa {nama_lain} di daftar ini cenderung tipis ya kak, karena di katalog belum ada "
                             "yang benar-benar menggabungkan semuanya.")
            return None
        # klarifikasi / situasi
        opsi = pend["opsi"]
        urutan = next((URUTAN[k] for k in P.token if k in URUTAN and URUTAN[k] < len(opsi)), None)
        if urutan is None:
            cocok = [(len(set(o["kata"]) & kata), j) for j, o in enumerate(opsi) if set(o["kata"]) & kata]
            if cocok:
                urutan = max(cocok, key=lambda x: (x[0], -x[1]))[1]
        if "semua" in kata and pend["jenis"] == "situasi":
            self.pref.fleksibel = True
            return self._cari(catatan="Siap! Mincy cariin yang serbaguna ya kak.")
        if urutan is not None:
            self.pref.tambah(opsi[urutan]["tambah"])
            self.pref.gabung(P)
            return self._cari(catatan=f"Siap! Mincy carikan yang {opsi[urutan]['label']}, ya.")
        return None   # jawabannya preferensi baru -> diproses seperti pesan biasa

    # ----------------------------------------------------------------- hasil
    def _cari(self, lagi: bool = False, longgar: bool = False, catatan: Optional[str] = None,
              tambahan: Optional[str] = None) -> Dict:
        rec = self.recommender
        h = rec.cari(self.pref, kecualikan=self.ditampilkan if lagi else None, longgar=longgar)
        items, status = h["items"], h["status"]
        awal = (catatan + "\n") if catatan else ""
        frasa = self._frasa()
        info_habis = ""
        if h["habis"]:
            info_habis = (f"\nOh iya kak, {h['habis'][0]['product_name']} sebenarnya cocok juga, tapi stoknya "
                          "lagi habis.")

        fams = [k for k in h["komponen"] if k in PROFIL][:3]
        if status in ("kombinasi_kosong", "lemah") and len(fams) >= 2:
            nama = [PROFIL[f]["nama"] for f in fams]
            self.pending = {"jenis": "dominan", "fams": fams}
            if len(fams) == 2:
                na, nb = nama
                tanya = (f"Kamu lebih suka yang dominan {na} dengan sedikit sentuhan {nb}, atau {nb} dengan "
                         f"sensasi {na}?")
                kombinasi = f"{na} dan {nb}"
            else:
                tanya = f"Mana yang paling penting buat kamu: {', '.join(nama[:-1])}, atau {nama[-1]}?"
                kombinasi = f"{', '.join(nama[:-1])}, dan {nama[-1]}"
            saran = [f"{n.capitalize()} dominan" for n in nama] + ["Keduanya tetap" if len(fams) == 2 else "Semuanya tetap"]
            if status == "kombinasi_kosong" or not items:
                return self._balas(
                    f"{awal}Untuk kombinasi aroma {kombinasi}, Mincy belum menemukan parfum yang benar-benar sesuai "
                    f"di katalog saat ini. Tapi, Mincy bisa bantu carikan alternatif, kok! {tanya}{info_habis}",
                    saran=saran)
            self._catat(items)
            return self._balas(
                f"{awal}Untuk kombinasi {kombinasi}, belum ada yang pas banget di katalog kak. Yang paling "
                f"mendekati:\n{self._daftar(items)}\n\nCek kartunya di bawah ya! {tanya}{info_habis}",
                items, saran=saran)
        if not items:
            self.sudah_tanya = True
            self.pending = {"jenis": "situasi", "opsi": KLARIFIKASI_SITUASI}
            dari = f" dari {' & '.join(self.pref.brands)}" if self.pref.brands else ""
            lagi_txt = "Semua yang cocok sudah Mincy tampilkan kak." if lagi else \
                f"Mincy belum menemukan {frasa}{dari} di katalog saat ini."
            return self._balas(f"{awal}{lagi_txt} Kamu mau coba aroma lain, atau pakai buat aktivitas apa? "
                               f"Mincy bantu carikan alternatif yang tersedia.{info_habis}",
                               saran=[o["label"] for o in KLARIFIKASI_SITUASI])

        self._catat(items)
        catatan_s = CATATAN_SITUASI if (self.pref.situasi or self.pref.fleksibel) else ""
        n = self.turn
        return self._balas(
            f"{awal}{INTRO[n % len(INTRO)].format(frasa=frasa, ada=self._asal(items))}\n{self._daftar(items)}\n\n"
            f"{(tambahan + chr(10)) if tambahan else ''}{PENUTUP[n % len(PENUTUP)]}{(' ' + catatan_s) if catatan_s else ''}{info_habis}", items,
            saran=["Yang lebih ringan", "Yang lebih manis", "Buat malam", "Rekomendasi lain"])

    def _catat(self, items: List[Dict]):
        self.ditampilkan |= {h["product_id"] for h in items}

    def _daftar_brand(self, brands: List[str]) -> Dict:
        produk = self.recommender.produk_brand(brands)
        nama = " & ".join(brands)
        lebih = f"\n...dan {len(produk) - 8} lainnya." if len(produk) > 8 else ""
        return self._balas(f"Mincy punya {len(produk)} parfum dari {nama} nih kak:\n{self._daftar(produk[:8], persen=False)}{lebih}\n\n"
                           "Cek kartunya di bawah ya! Kamu sukanya wangi yang kayak gimana? Biar Mincy pilihin yang paling cocok.",
                           produk[:8])

    def _mirip(self, item: Dict, murah: bool = False) -> Dict:
        self.konteks_mirip = item
        hasil = self.recommender.mirip(item, top_n=10 if murah else 5)
        if murah and hasil:   # yang paling mirip dulu disaring, lalu diurutkan dari yang termurah
            hasil = sorted(hasil, key=lambda h: (h["harga_mulai"] or 1e9, -(h["score"] or 0)))[:5]
        if item["sumber"] == "inspirasi":
            produk = [f"{self.recommender.df.at[j, 'product_name']} dari {self.recommender.df.at[j, 'brand']}"
                      for j in item["idx_toko"][:2]]
            kepala = f"Wah, {item['nama']} jadi inspirasi {' dan '.join(produk)} di Decant Temcy nih kak"
        else:
            if item["sumber"] == "toko":
                asal = "yang ada di Decant Temcy"
                if item["stok"] is not None and item["stok"] <= 0:
                    asal += ", tapi stoknya lagi habis"
            else:
                asal = "belum tersedia di katalog Decant Temcy"
            kepala = f"Mincy nemu {item['nama']} dari {item['brand']} ({asal})"
            if item["ringkas"]:
                kepala += f", wanginya kayak {item['ringkas']}"
        if not hasil:
            return self._balas(f"{kepala}. Tapi Mincy belum nemu yang mirip di koleksi Decant Temcy nih kak. "
                               "Coba ceritain wangi lain yang kamu suka ya!", [])
        self._catat(hasil)
        judul = ("Dari yang mirip, ini urut dari yang paling terjangkau" if murah
                 else "Yang paling mirip dari koleksi Decant Temcy")
        return self._balas(f"{kepala}. {judul}:\n{self._daftar(hasil)}\n\n"
                           "Cek kartunya di bawah ya kak! Mau Mincy cariin yang lain?", hasil,
                           saran=["Yang lebih murah", "Yang lebih manis", "Buat malam", "Rekomendasi lain"])


class SessionStore:
    """Menyimpan sesi di memori + menghapus sesi yang sudah lama tidak aktif.

    CATATAN: berlaku untuk 1 proses/worker saja. Kalau nanti pakai banyak worker
    atau banyak server, ganti dengan Redis atau tabel database.
    """

    def __init__(self, ttl_minutes: int = 60, maks: int = 5000):
        self.ttl = ttl_minutes * 60
        self.maks = maks
        self._data: Dict[str, Tuple[SesiChat, float]] = {}
        self._lock = threading.Lock()

    def get(self, session_id: str, recommender: Recommender) -> SesiChat:
        now = time.time()
        with self._lock:
            kadaluarsa = [k for k, (_, t) in self._data.items() if now - t > self.ttl]
            for k in kadaluarsa:
                del self._data[k]

            sesi: Optional[SesiChat] = self._data[session_id][0] if session_id in self._data else None
            if sesi is None:
                if len(self._data) >= self.maks:   # batasi memori: buang sesi paling lama diam
                    tertua = min(self._data, key=lambda k: self._data[k][1])
                    del self._data[tertua]
                sesi = SesiChat(recommender)
            else:
                sesi.recommender = recommender   # data diperbarui: percakapan tetap lanjut
            self._data[session_id] = (sesi, now)
            return sesi