"""Uji keandalan Mincy (perilaku tambahan): gender, harga/stok, urutan, anggaran, topik, FAQ, ketahanan.
Jalankan dari folder chatbot-api:  python -m tests.uji_andal"""
from app.data_loader import load_dataframe, load_referensi
from app.recommender import Recommender
from app.session import SesiChat

REC = Recommender(load_dataframe(), load_referensi())
DF = REC.df


def jalan(*pesan):
    s, h = SesiChat(REC), []
    for m in pesan:
        h.append(s.proses_pesan(m))
    return h


def recs(r):
    return r.get("recommendations") or []


def gender_ok(g):
    return lambda h: bool(recs(h[-1])) and all(k["gender"] in (g, "Unisex") for k in recs(h[-1]))


def harga_ok(batas, uk="5ml"):
    return lambda h: bool(recs(h[-1])) and all(k["harga"][uk] <= batas for k in recs(h[-1]))


def teks(*kata):
    return lambda h: not recs(h[-1]) and all(k in h[-1]["reply"].lower() for k in kata)


KASUS = [
    ("gender cowok", ["parfum cowok yang fresh"], gender_ok("Male")),
    ("gender cewek", ["cariin parfum cewek manis"], gender_ok("Female")),
    ("gender kemudian", ["cariin parfum fresh", "khusus cowok aja"], gender_ok("Male")),
    ("harga produk", ["berapa harga Invade?"], lambda h: "Rp29.000" in h[-1]["reply"] and len(recs(h[-1])) == 1),
    ("stok produk", ["stok glitch masih ada?"], lambda h: "stok" in h[-1]["reply"].lower() and len(recs(h[-1])) == 1),
    ("harga umum", ["harga parfum berapa ya"], teks("mulai")),
    ("termurah", ["yang termurah dong"], lambda h: bool(recs(h[-1])) and recs(h[-1])[0]["harga_mulai"] == int(DF["price_1ml"].min())),
    ("paling awet", ["yang paling awet"], lambda h: bool(recs(h[-1]))),
    ("terlaris", ["yang terlaris apa"], lambda h: bool(recs(h[-1]))),
    ("budget + aroma", ["parfum woody di bawah 25rb"], harga_ok(25000)),
    ("budget susulan", ["cariin parfum fresh", "yang di bawah 27rb"], harga_ok(27000)),
    ("budget terlalu kecil", ["budget 20rb"], teks("belum ada", "25.000")),
    ("brand belum ada", ["ada parfum Versace?"], lambda h: "belum ada" in h[-1]["reply"].lower()
     and all("versace" in str(DF.loc[DF["product_id"] == k["product_id"], "inspirator"].iloc[0]).lower() for k in recs(h[-1]))),
    ("wangi asing", ["wangi durian ada?"], teks("belum nemu")),
    ("identitas", ["kamu siapa?"], teks("mincy", "parfum")),
    ("curhat", ["aku lagi sedih nih"], teks("parfum")),
    ("luar topik", ["resep nasi goreng pedas dong"], teks("parfum")),
    ("luar topik 2", ["tolong bantuin tugas matematika aku"], teks("parfum")),
    ("terima kasih", ["terima kasih mincy"], lambda h: "sama-sama" in h[-1]["reply"].lower() and not recs(h[-1])),
    ("faq edp", ["apa bedanya edp dan edt?"], teks("edp")),
    ("faq ongkir", ["ongkirnya berapa"], teks("checkout")),
    ("tidak dipahami", ["asdfgh"], teks("belum nangkep")),
    ("situasi tetap jalan", ["parfum buat kuliah"], lambda h: bool(recs(h[-1]))),
    ("bukan salah tangkap 'pedas'", ["aku suka yang pedas rempah-rempah"], lambda h: "belum nangkep" not in h[-1]["reply"]),
    ("mirip produk toko", ["rekomendasi parfum mirip mykonos monaco royale"],
     lambda h: len(recs(h[-1])) == 5 and all(k["product_name"] != "Monaco Royale" for k in recs(h[-1]))),
    ("mirip lalu lebih murah", ["mirip monaco royale", "yang lebih murah"],
     lambda h: bool(recs(h[-1])) and [k["harga_mulai"] for k in recs(h[-1])] == sorted(k["harga_mulai"] for k in recs(h[-1]))),
    ("kombinasi sulit tetap ada pilihan", ["mau musky dan clean"], lambda h: bool(recs(h[-1]))),
    ("terlaris tidak dikira FAQ decant", ["Parfum terlaris di Decant Temcy?"], lambda h: bool(recs(h[-1]))),
    ("tidak menampilkan stok habis", ["cariin parfum fresh"],
     lambda h: all(next(x for x in [DF.loc[DF.product_id == k["product_id"], "stock_ml"].iloc[0]])  > 0 for k in recs(h[-1]))),
]

if __name__ == "__main__":
    gagal = 0
    for nama, pesan, cek in KASUS:
        h = jalan(*pesan)
        try:
            ok = bool(cek(h))
        except Exception:   # noqa: BLE001
            ok = False
        gagal += not ok
        print(("LULUS " if ok else "GAGAL ") + nama + ("" if ok else "  -> " + h[-1]["reply"][:140]))
    print(f"\n{len(KASUS) - gagal}/{len(KASUS)} lulus")
