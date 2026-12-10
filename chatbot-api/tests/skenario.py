"""Menjalankan 12 skenario pengujian ke logika chatbot (tanpa server). Jalankan: python -m tests.skenario"""
from app.data_loader import load_dataframe, load_referensi
from app.recommender import Recommender
from app.session import SesiChat

REC = Recommender(load_dataframe(), load_referensi())

SKENARIO = [
    ("1. Aroma fresh", ["cariin parfum yang seger dong"]),
    ("2. Aroma sweet", ["Aku suka parfum yang wanginya manis.", "yang manis seperti vanilla"]),
    ("3. Kombinasi fresh + sweet", ["Ada parfum yang wanginya fresh dan manis?", "Fresh dominan"]),
    ("4. Outdoor", ["aku mau parfum buat jalan-jalan outdoor"]),
    ("5. Indoor", ["aku mau yang cocok dipakai ke kampus"]),
    ("6. Siang hari", ["parfum buat siang hari dong"]),
    ("7. Malam hari", ["Mau parfum yang elegan buat malam"]),
    ("8. Semua situasi", ["Aku mau parfum yang bisa dipakai outdoor, indoor, siang, dan malam."]),
    ("9. Tidak tersedia", ["ada parfum yang wanginya oud smoky tapi manis dan segar banget?"]),
    ("10. Ganti preferensi", ["Aku suka parfum fresh.", "Aquatic.", "ganti deh, aku mau woody aja"]),
    ("11. Tanpa karakter spesifik", ["tolong rekomendasikan parfum"]),
    ("12. Pakai preferensi sebelumnya", ["aku mau vanilla tapi nggak mau terlalu manis", "kasih rekomendasi lain dong"]),
]

if __name__ == "__main__":
    for judul, pesan in SKENARIO:
        print("=" * 78, "\n", judul)
        s = SesiChat(REC)
        for m in pesan:
            r = s.proses_pesan(m)
            print(f"\n>> {m}\n{r['reply']}")
            if r["recommendations"]:
                print("   [cards]", [(c['product_name'], c['match_percent']) for c in r["recommendations"]])
            if r["suggestions"]:
                print("   [saran]", r["suggestions"])