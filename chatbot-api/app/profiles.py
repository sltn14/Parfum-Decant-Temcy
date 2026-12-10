"""Basis pengetahuan Mincy: keluarga aroma, gaya, situasi pemakaian, dan intensitas.

Semua istilah mengacu ke kosakata accords/characteristic/notes yang ada di katalog.
Ini heuristik berbasis karakter aroma, bukan jaminan performa parfum.
"""

# user (Indonesia) -> istilah katalog (Inggris), dipakai untuk mengenali note spesifik
KAMUS_TERJEMAHAN = {
    "kayu": "woody", "berkayu": "woody", "bunga": "floral", "berbunga": "floral",
    "pedas": "spicy", "rempah": "spicy", "kesturi": "musk", "tanah": "earthy",
    "berasap": "smoky", "asap": "smoky", "bubuk": "powdery", "bedak": "powdery",
    "krim": "creamy", "hijau": "green", "hangat": "warm", "laut": "marine",
    "vanila": "vanilla", "vanili": "vanilla", "melati": "jasmine", "mawar": "rose",
    "cendana": "sandalwood", "jeruk": "orange", "apel": "apple", "pir": "pear",
    "stroberi": "strawberry", "nanas": "pineapple", "mangga": "mango", "pisang": "banana",
    "madu": "honey", "karamel": "caramel", "jahe": "ginger", "cengkeh": "clove",
    "garam": "salt", "asin": "salty", "kopi": "coffee", "kelapa": "coconut",
    "cokelat": "chocolate", "coklat": "chocolate", "teh": "tea", "persik": "peach",
    "anggur": "grape", "lavendel": "lavender", "kayu manis": "cinnamon",
}


def _p(nama, kata, accord, notes=(), jenis="aroma"):
    return {"nama": nama, "kata": list(kata), "accord": accord, "notes": list(notes), "jenis": jenis}


# --- keluarga aroma & gaya ----------------------------------------------------------
PROFIL = {
    "fresh": _p("fresh", ["segar", "seger", "segeran", "fresh", "sejuk", "adem"],
                {"fresh": 1, "aquatic": .9, "marine": .9, "ozonic": .9, "clean": .7, "citrus": .7,
                 "green": .6, "soapy": .5},
                ["mint", "marine", "aquatic", "ozonic", "water", "sea", "salt", "cucumber",
                 "lemon", "bergamot", "grapefruit", "lime"]),
    "sweet": _p("manis", ["manis", "sweet", "permen", "dessert"],
                {"sweet": 1, "candy": 1, "caramel": 1, "honey": 1, "vanilla": .8, "gourmand": .8,
                 "lactonic": .6, "creamy": .5},
                ["vanilla", "caramel", "honey", "praline", "sugar", "candy", "tonka", "marshmallow",
                 "nectar", "cream", "milk"]),
    "fruity": _p("buah-buahan", ["buah", "buahan", "fruity", "fruit", "berry"],
                 {"fruity": 1, "tropical": .8, "mango": 1, "cherry": 1, "pear": 1, "apple": 1, "peach": 1},
                 ["apple", "apricot", "banana", "berries", "blackberry", "blackcurrant", "cassis", "cherry",
                  "currant", "fig", "kiwi", "lychee", "mango", "melon", "peach", "pear", "pineapple",
                  "raspberry", "strawberry", "watermelon"]),
    "tropical": _p("tropical", ["tropis", "tropical"],
                   {"tropical": 1, "mango": .8, "coconut": .8, "fruity": .5},
                   ["pineapple", "mango", "coconut", "banana", "passionfruit", "papaya", "lychee"]),
    "citrus": _p("citrus", ["citrus", "sitrus", "lemon", "lime"],
                 {"citrus": 1},
                 ["lemon", "bergamot", "orange", "grapefruit", "mandarin", "yuzu", "lime", "tangerine", "citron"]),
    "aquatic": _p("aquatic", ["aquatic", "laut", "marine", "ombak"],
                  {"aquatic": 1, "marine": 1, "ozonic": .8, "salty": .8},
                  ["marine", "sea", "salt", "ozonic", "water", "seaweed"]),
    "floral": _p("floral", ["bunga", "floral", "florals", "flower"],
                 {"floral": 1, "white floral": 1, "rose": 1},
                 ["rose", "jasmine", "lavender", "iris", "violet", "peony", "magnolia", "gardenia",
                  "tuberose", "lily", "mimosa", "geranium", "freesia", "blossom", "flower", "neroli"]),
    "woody": _p("woody", ["kayu", "berkayu", "woody", "cedar"],
                {"woody": 1, "soft woody": .9, "cashmeran": .8, "earthy": .3},
                ["cedar", "cedarwood", "sandalwood", "guaiac", "oakmoss", "wood", "cashmeran", "vetiver"]),
    "musky": _p("musky", ["musk", "musky", "kesturi"],
                {"musky": 1, "musk": 1, "clean musky": 1, "ambrette": .8},
                ["musk", "ambrette"]),
    "vanilla": _p("vanilla", ["vanilla", "vanila", "vanili"],
                  {"vanilla": 1, "gourmand": .4, "sweet": .3}, ["vanilla", "tonka"]),
    "amber": _p("amber", ["amber", "ambery"],
                {"amber": 1, "ambery": 1, "warm spicy": .4},
                ["amber", "ambergris", "ambroxan", "labdanum", "benzoin"]),
    "spicy": _p("spicy", ["spicy", "pedas", "rempah"],
                {"spicy": 1, "warm spicy": 1, "fresh spicy": .9},
                ["pepper", "cardamom", "cinnamon", "ginger", "nutmeg", "saffron", "anise", "coriander", "clove"]),
    "powdery": _p("powdery", ["powdery", "bedak", "bedaknya"],
                  {"powdery": 1, "soft": .6}, ["iris", "violet", "cotton", "powder", "heliotrope"]),
    "clean": _p("clean", ["clean", "bersih", "sabun", "soapy", "laundry"],
                {"clean": 1, "soapy": 1, "aldehydic": .8, "clean musky": .9},
                ["aldehydes", "soap", "cotton", "white musk"]),
    "green": _p("green", ["green", "hijau", "rumput", "daun"],
                {"green": 1}, ["leaf", "grass", "basil", "tea", "galbanum"]),
    "gourmand": _p("gourmand", ["gourmand", "creamy", "susu", "gurih"],
                   {"gourmand": 1, "creamy": .9, "lactonic": .8, "caramel": .8, "candy": .8, "vanilla": .6},
                   ["caramel", "praline", "chocolate", "coffee", "almond", "cream", "milk", "tonka", "coconut"]),
    "smoky": _p("smoky", ["smoky", "berasap", "asap"],
                {"smoky": 1}, ["incense", "smoke", "tobacco", "birch", "oud"]),
    "leather": _p("leather", ["leather"], {"leather": 1}, ["leather", "suede"]),
    "earthy": _p("earthy", ["earthy"], {"earthy": 1}, ["patchouli", "moss", "vetiver", "oakmoss"]),
    "aromatic": _p("aromatic", ["aromatic", "aromatik", "herbal"],
                   {"aromatic": 1, "fresh spicy": .5},
                   ["lavender", "sage", "rosemary", "mint", "basil", "thyme", "artemisia"]),
    "warm": _p("hangat", ["warm", "hangat"],
               {"warm spicy": 1, "amber": .9, "ambery": .9, "vanilla": .7, "leather": .5, "smoky": .4},
               ["amber", "cinnamon", "vanilla", "cardamom", "patchouli", "tonka"]),
    # gaya (tidak punya notes, hanya karakter accord)
    "elegan": _p("elegan", ["elegan", "mewah", "luxury", "classy", "dewasa", "mature"],
                 {"woody": .8, "amber": .9, "white floral": .8, "powdery": .6, "musky": .6,
                  "leather": .7, "warm spicy": .6, "aromatic": .4}, jenis="gaya"),
    "sensual": _p("sensual", ["sensual", "seksi", "sexy", "menggoda"],
                  {"amber": 1, "vanilla": .9, "musky": .8, "warm spicy": .7, "leather": .7, "gourmand": .6},
                  jenis="gaya"),
    "kalem": _p("kalem", ["kalem", "calm", "tenang"],
                {"powdery": 1, "musky": .9, "clean": .8, "soft woody": .7, "soapy": .6, "clean musky": .9},
                jenis="gaya"),
}

# kata user -> nama profil
KATA_PROFIL = {k: nama for nama, p in PROFIL.items() for k in p["kata"]}

# --- situasi pemakaian ---------------------------------------------------------------
SITUASI = {
    "outdoor": {
        "label": "aktivitas outdoor",
        "kata": ["outdoor", "luar ruangan", "di luar", "jalan jalan", "jalan", "traveling", "travel",
                 "liburan", "pantai", "hiking", "olahraga", "piknik", "bersepeda", "camping", "ngampus outdoor"],
        "accord": {"fresh": 1, "citrus": 1, "aquatic": 1, "marine": 1, "green": 1, "ozonic": .8,
                   "salty": .8, "tropical": .6, "fruity": .5, "clean": .6, "aromatic": .4,
                   "warm spicy": -.6, "amber": -.5, "smoky": -.7, "leather": -.6, "gourmand": -.5},
        "teks": ["outdoor", "pantai", "liburan", "cuaca panas", "traveling", "jalan jalan", "segar"],
        "alasan": "karakternya segar dan ringan, enak buat aktivitas di luar ruangan",
    },
    "indoor": {
        "label": "aktivitas indoor",
        "kata": ["indoor", "dalam ruangan", "kantor", "kerja", "kuliah", "kampus", "meeting", "rapat",
                 "ruangan ber ac", "ber ac", "sekolah", "kelas", "belajar", "ngantor", "office", "wfh"],
        "accord": {"clean": 1, "powdery": 1, "soapy": .9, "musky": .9, "clean musky": 1, "soft woody": .7,
                   "floral": .6, "white floral": .6, "aldehydic": .5, "fresh": .5, "woody": .4,
                   "warm spicy": -.5, "smoky": -.7, "leather": -.5, "amber": -.3},
        "teks": ["kantor", "kerja", "kampus", "ruangan", "office", "nyaman", "tidak bikin pusing", "lembut"],
        "alasan": "wanginya lembut dan nyaman dipakai di dalam ruangan",
    },
    "siang": {
        "label": "siang hari",
        "kata": ["siang", "pagi", "panas", "daytime", "harian", "sehari hari", "tengah hari"],
        "accord": {"fresh": 1, "citrus": 1, "aquatic": 1, "marine": 1, "ozonic": .8, "green": .8,
                   "fruity": .8, "clean": .7, "tropical": .6, "aromatic": .5,
                   "amber": -.6, "warm spicy": -.6, "smoky": -.7, "leather": -.6, "gourmand": -.5},
        "teks": ["siang", "cuaca panas", "panas", "harian", "daily", "tropis", "segar"],
        "alasan": "karakternya ringan dan segar, cocok buat siang hari",
    },
    "malam": {
        "label": "malam hari",
        "kata": ["malam", "dinner", "date", "formal", "party", "pesta", "hangout", "clubbing", "nongkrong malam",
                 "kondangan", "acara malam"],
        "accord": {"warm spicy": 1, "amber": 1, "woody": 1, "vanilla": .9, "spicy": .8, "leather": .8,
                   "smoky": .7, "musky": .7, "gourmand": .8, "white floral": .6, "sweet": .5,
                   "floral": .4, "aromatic": .3, "aquatic": -.5, "marine": -.5, "ozonic": -.4, "clean": -.3},
        "teks": ["malam", "dinner", "date", "formal", "elegan", "seksi", "sensual", "party", "hangout"],
        "alasan": "karakternya hangat dan lebih menonjol, pas buat malam hari",
    },
}
FLEKSIBEL_KATA = ["semua situasi", "segala situasi", "semua suasana", "segala suasana", "serbaguna", "versatile",
                  "all day", "semua acara", "kapan saja", "kapan aja", "semua kondisi", "fleksibel",
                  "semua aktivitas", "segala aktivitas", "bisa buat semua", "bisa dipakai semua"]

# --- intensitas (heuristik dari karakter aroma, katalog tidak punya data sillage) -------
INTENSITAS = {
    "ringan": {"accord": {"fresh": 1, "aquatic": 1, "marine": 1, "clean": 1, "citrus": .9, "powdery": .9,
                          "soapy": .9, "musky": .7, "green": .8, "aldehydic": .6, "floral": .4,
                          "warm spicy": -.8, "smoky": -1, "leather": -.8, "amber": -.6, "gourmand": -.6,
                          "spicy": -.5},
               "label": "ringan dan tidak terlalu menyengat"},
    "kuat": {"accord": {"warm spicy": 1, "amber": 1, "smoky": 1, "leather": .9, "gourmand": .8,
                        "woody": .7, "vanilla": .7, "spicy": .7, "sweet": .4,
                        "aquatic": -.4, "clean": -.4, "fresh": -.3},
             "label": "lebih pekat dan menonjol"},
}
KATA_KUAT = {"strong", "kuat", "menyengat", "nyengat", "tajam", "berat", "pekat", "nusuk"}
KATA_RINGAN = {"ringan", "lembut", "soft", "tipis", "subtle", "halus"}

KATA_GENDER = {
    "Male": ["cowok", "cowo", "pria", "laki", "maskulin", "lelaki", "male"],
    "Female": ["cewek", "cewe", "wanita", "perempuan", "feminin", "female"],
    "Unisex": ["unisex"],
}

# --- opsi pertanyaan lanjutan (satu pertanyaan, bukan interogasi) -----------------------
KLARIFIKASI = {
    "sweet": [
        {"label": "manis yang fresh dan ringan", "tambah": {"profil": {"sweet": 1, "fresh": .8}, "intensitas": "ringan"},
         "kata": ["fresh", "ringan", "segar"]},
        {"label": "manis seperti vanilla", "tambah": {"profil": {"vanilla": 1, "sweet": .6}},
         "kata": ["vanilla", "vanila"]},
        {"label": "manis yang warm dan elegan", "tambah": {"profil": {"sweet": 1, "warm": .8, "elegan": .7}},
         "kata": ["warm", "hangat", "elegan"]},
    ],
    "fresh": [
        {"label": "fresh yang citrus", "tambah": {"profil": {"fresh": 1, "citrus": 1}}, "kata": ["citrus", "jeruk"]},
        {"label": "fresh yang aquatic", "tambah": {"profil": {"fresh": 1, "aquatic": 1}}, "kata": ["aquatic", "laut"]},
        {"label": "fresh yang clean dan lembut", "tambah": {"profil": {"fresh": 1, "clean": 1}},
         "kata": ["clean", "bersih", "lembut"]},
    ],
    "fruity": [
        {"label": "buah yang segar (citrus)", "tambah": {"profil": {"fruity": 1, "citrus": .8, "fresh": .5}},
         "kata": ["segar", "citrus", "fresh"]},
        {"label": "buah yang manis", "tambah": {"profil": {"fruity": 1, "sweet": .8}}, "kata": ["manis", "sweet"]},
        {"label": "buah tropis", "tambah": {"profil": {"fruity": 1, "tropical": 1}}, "kata": ["tropis", "tropical"]},
    ],
    "floral": [
        {"label": "floral yang lembut dan powdery", "tambah": {"profil": {"floral": 1, "powdery": .8}},
         "kata": ["lembut", "powdery", "bedak"]},
        {"label": "floral yang segar", "tambah": {"profil": {"floral": 1, "fresh": .8}}, "kata": ["segar", "fresh"]},
        {"label": "floral yang manis", "tambah": {"profil": {"floral": 1, "sweet": .8}}, "kata": ["manis", "sweet"]},
    ],
    "woody": [
        {"label": "woody yang segar", "tambah": {"profil": {"woody": 1, "fresh": .8}}, "kata": ["segar", "fresh"]},
        {"label": "woody yang hangat", "tambah": {"profil": {"woody": 1, "warm": .9}}, "kata": ["hangat", "warm"]},
        {"label": "woody yang clean dan musky", "tambah": {"profil": {"woody": 1, "musky": .8, "clean": .6}},
         "kata": ["clean", "musky", "bersih"]},
    ],
}
KLARIFIKASI_SITUASI = [
    {"label": "buat outdoor", "tambah": {"situasi": ["outdoor"]}, "kata": ["outdoor", "luar"]},
    {"label": "buat indoor (kerja/kuliah)", "tambah": {"situasi": ["indoor"]}, "kata": ["indoor", "kerja", "kuliah", "kantor"]},
    {"label": "buat siang hari", "tambah": {"situasi": ["siang"]}, "kata": ["siang"]},
    {"label": "buat malam hari", "tambah": {"situasi": ["malam"]}, "kata": ["malam"]},
]