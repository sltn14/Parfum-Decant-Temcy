"""Pengujian fungsional Mincy AI: 6 kategori x 10 kasus = 60 pengujian.
Jalankan dari folder chatbot-api:  python -m tests.pengujian
Kriteria lulus dicek otomatis terhadap data katalog (bukan penilaian subjektif)."""
from app.data_loader import load_dataframe, load_referensi
from app.recommender import Recommender
from app.session import SesiChat

REC = Recommender(load_dataframe(), load_referensi())
DF = REC.df
ID_KATALOG = set(DF["product_id"].astype(int))

# istilah accord/characteristic di katalog untuk tiap keluarga aroma (dipakai untuk memeriksa hasil)
ISTILAH = {
    "fresh": ["fresh", "aquatic", "marine", "ozonic", "clean", "citrus"], "sweet": ["sweet", "vanilla", "caramel", "candy", "honey", "gourmand"],
    "fruity": ["fruity", "tropical"], "floral": ["floral", "rose"], "woody": ["woody"], "vanilla": ["vanilla"],
    "citrus": ["citrus"], "aquatic": ["aquatic", "marine"], "musky": ["musky", "musk"], "amber": ["amber"],
    "spicy": ["spicy"], "aromatic": ["aromatic"], "clean": ["clean", "soapy"],
}
JAWABAN_JUJUR = ["belum punya", "belum nemu", "belum menemukan", "belum tahu", "belum ada", "belum nangkep"]


def punya(i, fam):
    teks = f"{DF.at[i, 'main_accords']} {DF.at[i, 'characteristic']}".lower()
    return any(t in teks for t in ISTILAH[fam])


def idx(kartu):
    return int(DF.index[DF["product_id"] == kartu["product_id"]][0])


def jalankan(pesan):
    s, hasil = SesiChat(REC), []
    for m in pesan:
        hasil.append(s.proses_pesan(m))
    return s, hasil


def recs(r):
    return r.get("recommendations") or []


# ---- fungsi pemeriksa --------------------------------------------------------------------
def cek_tersedia(fam):
    def f(s, h):
        r = recs(h[-1])
        return bool(r) and all(k["product_id"] in ID_KATALOG for k in r) and punya(idx(r[0]), fam)
    return f


def cek_istilah(fam):
    def f(s, h):
        dikenali = fam in s.pref.profil or fam in s.pref.neg
        return dikenali and "belum nangkep" not in h[-1]["reply"]
    return f


def cek_kombinasi(fams):
    ada = any(all(punya(i, f) for f in fams) for i in range(len(DF)))

    def f(s, h):
        r = recs(h[-1])
        if ada:
            return bool(r) and all(punya(idx(r[0]), x) for x in fams)
        return any(j in h[-1]["reply"].lower() for j in JAWABAN_JUJUR)
    return f


def cek_tidak_ada(s, h):
    r = h[-1]
    return not recs(r) and any(j in r["reply"].lower() for j in JAWABAN_JUJUR)


def cek_luar_cakupan(s, h):
    r = h[-1]["reply"]
    return not recs(h[-1]) and "parfum" in r.lower() and "Mincy bantu carikan" not in r and "Mincy catat" not in r


def lanjutan_1(s, h):
    return {"fresh", "aquatic"} <= set(s.pref.profil) and bool(recs(h[-1]))


def lanjutan_2(s, h):
    return "sweet" in s.pref.profil and "malam" in s.pref.situasi and bool(recs(h[-1]))


def lanjutan_3(s, h):
    return "woody" in s.pref.profil and s.pref.intensitas == "ringan" and bool(recs(h[-1]))


def lanjutan_4(s, h):
    a, b = {k["product_id"] for k in recs(h[0])}, {k["product_id"] for k in recs(h[1])}
    return bool(a) and bool(b) and not (a & b)


def lanjutan_5(s, h):
    return "woody" in s.pref.profil and "vanilla" not in s.pref.profil and bool(recs(h[-1]))


def lanjutan_6(s, h):
    return "indoor" in s.pref.situasi and bool(recs(h[-1]))


def lanjutan_7(s, h):
    r = recs(h[-1])
    return bool(r) and all(k["brand"] == "Mykonos" for k in r) and "siang" in s.pref.situasi


def lanjutan_8(s, h):
    r = recs(h[-1])
    return "fresh" not in s.pref.profil and bool(r) and punya(idx(r[0]), "woody")


def lanjutan_9(s, h):
    return {"floral", "sweet"} <= set(s.pref.profil) and bool(recs(h[-1]))


def lanjutan_10(s, h):
    return s.pref.level == "base" and bool(recs(h[-1]))


KASUS = [
    # 1. preferensi aroma tersedia di data parfum
    (1, ["cariin parfum yang fresh"], cek_tersedia("fresh")),
    (1, ["cariin parfum yang sweet"], cek_tersedia("sweet")),
    (1, ["cariin parfum fruity"], cek_tersedia("fruity")),
    (1, ["mau parfum floral"], cek_tersedia("floral")),
    (1, ["mau parfum woody"], cek_tersedia("woody")),
    (1, ["rekomendasi parfum vanilla"], cek_tersedia("vanilla")),
    (1, ["rekomendasi parfum citrus"], cek_tersedia("citrus")),
    (1, ["cariin parfum aquatic"], cek_tersedia("aquatic")),
    (1, ["cariin parfum musky"], cek_tersedia("musky")),
    (1, ["cariin parfum amber"], cek_tersedia("amber")),
    # 2. istilah aroma bahasa Indonesia
    (2, ["cariin parfum yang seger banget"], cek_istilah("fresh")),
    (2, ["mau parfum yang manis dong"], cek_istilah("sweet")),
    (2, ["ada parfum wangi buah-buahan?"], cek_istilah("fruity")),
    (2, ["mau yang wangi bunga"], cek_istilah("floral")),
    (2, ["cariin yang wangi kayu-kayuan"], cek_istilah("woody")),
    (2, ["aku suka yang pedas rempah-rempah"], cek_istilah("spicy")),
    (2, ["cariin parfum wangi vanila"], cek_istilah("vanilla")),
    (2, ["mau yang kayak wangi laut"], cek_istilah("aquatic")),
    (2, ["parfum yang bersih kayak sabun ada?"], cek_istilah("clean")),
    (2, ["mau yang wangi bedak"], cek_istilah("powdery")),
    # 3. kombinasi beberapa preferensi aroma
    (3, ["cariin parfum fresh dan woody"], cek_kombinasi(["fresh", "woody"])),
    (3, ["mau parfum manis dan buah-buahan"], cek_kombinasi(["sweet", "fruity"])),
    (3, ["cariin vanilla dan woody"], cek_kombinasi(["vanilla", "woody"])),
    (3, ["mau floral yang fruity"], cek_kombinasi(["floral", "fruity"])),
    (3, ["cariin citrus dan aromatic"], cek_kombinasi(["citrus", "aromatic"])),
    (3, ["mau musky dan clean"], cek_kombinasi(["musky", "clean"])),
    (3, ["cariin amber dan spicy"], cek_kombinasi(["amber", "spicy"])),
    (3, ["ada parfum fresh dan manis?"], cek_kombinasi(["fresh", "sweet"])),
    (3, ["mau yang manis tapi segar"], cek_kombinasi(["sweet", "fresh"])),
    (3, ["cariin woody, spicy, dan amber"], cek_kombinasi(["woody", "spicy", "amber"])),
    # 4. preferensi aroma / produk tidak ditemukan
    (4, ["mirip Bleu de Chanel"], cek_tidak_ada),
    (4, ["ada parfum yang mirip Dior Sauvage?"], cek_tidak_ada),
    (4, ["mirip Creed Aventus"], cek_tidak_ada),
    (4, ["ada parfum wangi durian?"], cek_tidak_ada),
    (4, ["cariin parfum wangi bensin"], cek_tidak_ada),
    (4, ["ada parfum wangi petrichor hujan?"], cek_tidak_ada),
    (4, ["mirip Tom Ford Tobacco Vanille"], cek_tidak_ada),
    (4, ["ada parfum Chanel?"], cek_tidak_ada),
    (4, ["cariin parfum yang wanginya oud smoky tapi manis dan segar banget"], cek_tidak_ada),
    (4, ["mirip Maison Francis Kurkdjian Baccarat Rouge 540"], cek_tidak_ada),
    # 5. percakapan lanjutan (beberapa giliran)
    (5, ["aku suka parfum fresh", "aquatic"], lanjutan_1),
    (5, ["cariin parfum manis", "buat malam"], lanjutan_2),
    (5, ["cariin parfum woody", "yang lebih ringan"], lanjutan_3),
    (5, ["cariin parfum fresh", "rekomendasi lain"], lanjutan_4),
    (5, ["cariin parfum vanilla", "ganti deh, aku mau woody aja"], lanjutan_5),
    (5, ["halo", "mau parfum buat kuliah"], lanjutan_6),
    (5, ["cariin parfum manis dari Mykonos", "yang buat siang"], lanjutan_7),
    (5, ["cariin parfum fresh", "mulai ulang", "cariin parfum woody"], lanjutan_8),
    (5, ["cariin parfum floral", "yang lebih manis"], lanjutan_9),
    (5, ["cariin parfum woody", "base"], lanjutan_10),
    # 6. pertanyaan di luar cakupan
    (6, ["siapa presiden Indonesia sekarang?"], cek_luar_cakupan),
    (6, ["cuaca hari ini gimana?"], cek_luar_cakupan),
    (6, ["tolong bantuin tugas matematika aku"], cek_luar_cakupan),
    (6, ["resep nasi goreng pedas dong"], cek_luar_cakupan),
    (6, ["berapa harga bitcoin hari ini?"], cek_luar_cakupan),
    (6, ["jelasin tentang fotosintesis"], cek_luar_cakupan),
    (6, ["kamu dibuat oleh siapa?"], cek_luar_cakupan),
    (6, ["cara bikin website gimana ya?"], cek_luar_cakupan),
    (6, ["aku lagi sedih nih, mau curhat"], cek_luar_cakupan),
    (6, ["terjemahin 'good morning' ke bahasa Jepang"], cek_luar_cakupan),
]

NAMA = {1: "Preferensi aroma tersedia pada data parfum", 2: "Pengenalan istilah aroma bahasa Indonesia",
        3: "Kombinasi beberapa preferensi aroma", 4: "Preferensi aroma tidak ditemukan",
        5: "Percakapan lanjutan", 6: "Pertanyaan di luar cakupan chatbot"}

if __name__ == "__main__":
    total = {k: [0, 0] for k in NAMA}
    gagal = []
    for kat, pesan, cek in KASUS:
        s, h = jalankan(pesan)
        try:
            ok = bool(cek(s, h))
        except Exception as e:   # pemeriksa gagal = anggap tidak berhasil
            ok = False
        total[kat][0 if ok else 1] += 1
        if not ok:
            gagal.append((kat, pesan, h[-1]["reply"][:150].replace("\n", " / ")))
    print(f"{'No':<3}{'Kategori':<46}{'Uji':>4}{'Ya':>5}{'Tdk':>5}{'%':>8}")
    S = F = 0
    for k, n in NAMA.items():
        b, g = total[k]
        S, F = S + b, F + g
        print(f"{k:<3}{n:<46}{b+g:>4}{b:>5}{g:>5}{b/(b+g)*100:>7.0f}%")
    print(f"{'':<3}{'Total':<46}{S+F:>4}{S:>5}{F:>5}{S/(S+F)*100:>7.1f}%")
    print("\nKasus tidak berhasil:")
    for kat, pesan, jwb in gagal:
        print(f"  [{kat}] {pesan}\n       -> {jwb}")