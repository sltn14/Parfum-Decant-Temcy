"""Klasifikasi intent pesan user: TF-IDF (char n-gram) + Logistic Regression.

Dilatih sekali saat server menyala dari data/intent/intent_train.csv. Hanya memakai
scikit-learn dan pandas yang sudah ada di requirements.txt.
"""
import os
import re
from typing import Tuple

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

from app import config

_KANDIDAT_PATH = [
    os.getenv("INTENT_TRAIN_PATH", ""),
    os.path.join(config.DATA_DIR, "intent", "intent_train.csv"),
    os.path.join(config.DATA_DIR, "intent_train.csv"),
]
BATAS_YAKIN = float(os.getenv("INTENT_MIN_PROB", "0.45"))


def _cari_path() -> str:
    for p in _KANDIDAT_PATH:
        if p and os.path.exists(p):
            return p
    raise RuntimeError("File intent_train.csv tidak ditemukan. Taruh di data/intent/intent_train.csv")


def bersihkan(teks: str) -> str:
    teks = re.sub(r"[^a-z0-9\s]", " ", str(teks).lower())
    return re.sub(r"\s+", " ", teks).strip()


def buat_model() -> Pipeline:
    return Pipeline([
        ("tfidf", TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 4), sublinear_tf=True)),
        ("clf", LogisticRegression(max_iter=1000, C=10, class_weight="balanced")),
    ])


class IntentClassifier:
    def __init__(self, path: str = ""):
        df = pd.read_csv(path or _cari_path())
        self.model = buat_model()
        self.model.fit(df["text"].map(bersihkan), df["intent"])

    def prediksi(self, pesan: str) -> Tuple[str, float]:
        """Mengembalikan (intent, probabilitas). Kalau kurang yakin -> ('tidak_yakin', prob)."""
        x = [bersihkan(pesan)]
        proba = self.model.predict_proba(x)[0]
        k = int(proba.argmax())
        label, p = self.model.classes_[k], float(proba[k])
        return (label, p) if p >= BATAS_YAKIN else ("tidak_yakin", p)