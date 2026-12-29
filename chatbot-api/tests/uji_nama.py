"""Uji penyebutan nama parfum: detail, perbandingan, inspirasi, dan parfum yang tidak dikenal.
Jalankan dari folder chatbot-api:  python -m tests.uji_nama"""
from app.data_loader import load_dataframe, load_referensi
from app.recommender import Recommender
from app.session import SesiChat

df = load_dataframe()
if df["price_10ml"].isna().all():
    df["price_10ml"] = df["price_5ml"] * 2 * 0.9   # Excel contoh belum punya kolom 10 ml
REC = Recommender(df, load_referensi())


def tanya(*pesan):
    s = SesiChat(REC)
    for p in pesan:
        h = s.proses_pesan(p)
    return h, [k["product_name"] for k in h["recommendations"] or []], h["reply"]


KASUS = [
    # produk toko: jawaban harus tentang produk itu, bukan kata di dalam namanya
    ("apa top notes California Blue?", lambda h, r, t: r == ["California Blue"] and "Lavender" in t),
    ("notes mykonos invade apa", lambda h, r, t: r == ["Invade"] and "Pink Pepper" in t),
    ("ceritain tentang pink beach dong", lambda h, r, t: r == ["Pink Beach"]),
    ("harga 10 ml invade berapa", lambda h, r, t: r == ["Invade"] and "10ml" in t and "2ml" not in t),
    ("bandingkan invade dan glitch", lambda h, r, t: r == ["Invade", "Glitch"]),
    ("bagusan monaco royale atau sorrento", lambda h, r, t: r == ["Monaco Royale", "Sorrento"]),
    # nama yang juga kata sehari-hari tidak boleh salah tangkap
    ("parfum buat sore hari", lambda h, r, t: "Ini detail" not in t),
    ("detail hmns sore", lambda h, r, t: r == ["Sore"]),
    # parfum luar yang jadi inspirasi produk toko
    ("mirip creed aventus", lambda h, r, t: set(r[:2]) == {"Nuit", "Glitch"} and not h.get("unknown_perfume")),
    ("ada chanel coco mademoiselle ga", lambda h, r, t: r[0] == "Sore" and "belum ada" in t),
    ("ada dior sauvage?", lambda h, r, t: r[0] == "Just Aswad" and "belum ada" in t and "Sauvage Elixir" in t),
    ("notes baccarat rouge 540 apa aja?", lambda h, r, t: r[0] == "Fantasy"),
    ("parfums de marly delina exclusif", lambda h, r, t: r[0] == "Royal Ispahan"),
    # parfum luar yang datanya tidak ada: jujur dan ditandai, tidak menebak dari kata di namanya
    ("mirip tom ford oud wood", lambda h, r, t: not r and h["unknown_perfume"] == "Tom Ford Oud Wood"),
    ("saya biasa pakai ysl black opium, ada yang mirip?", lambda h, r, t: not r and h["unknown_perfume"] == "YSL Black Opium"),
    ("mirip bleu de chanel", lambda h, r, t: not r and h["unknown_perfume"]),
    ("mirip parfum dari le labo santal 33", lambda h, r, t: not r and h["unknown_perfume"] == "Le Labo Santal 33"),
    # permintaan biasa tidak terganggu
    ("mykonos yang segar", lambda h, r, t: "fresh" in t and not h.get("unknown_perfume")),
    ("parfum woody di bawah 25rb", lambda h, r, t: bool(r) and not h.get("unknown_perfume")),
    ("rekomendasi parfum oud", lambda h, r, t: not h.get("unknown_perfume")),
    ("ada parfum mykonos buat cewek?", lambda h, r, t: "belum punya" not in t and not h.get("unknown_perfume")),
    ("lattafa apa aja", lambda h, r, t: bool(r) and not h.get("unknown_perfume")),
]

if __name__ == "__main__":
    lulus = 0
    for pesan, cek in KASUS:
        h, r, t = tanya(pesan)
        ok = bool(cek(h, r, t))
        lulus += ok
        print("LULUS" if ok else "GAGAL", pesan, "" if ok else f"-> {r[:3]} {h.get('unknown_perfume')} {t[:160]}")
    print(f"\n{lulus}/{len(KASUS)} lulus")
    raise SystemExit(lulus != len(KASUS))
