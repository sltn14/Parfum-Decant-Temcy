import logging
import secrets
import threading
import time
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException, Request

from app import config
from app.data_loader import load_dataframe, load_referensi
from app.intent import IntentClassifier
from app.recommender import Recommender
from app.schemas import ChatRequest, ChatResponse
from app.session import SessionStore

log = logging.getLogger("mincy")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

BALASAN_ERROR = {
    "reply": "Maaf kak, Mincy lagi ada kendala sebentar. Coba kirim ulang pesannya ya, atau cari lewat katalog dulu.",
    "recommendations": None,
    "suggestions": ["Fresh", "Manis", "Buat malam"],
    "preferences": None,
}


def _muat(app: FastAPI):
    """Bangun data baru lalu tukar sekaligus. Kalau gagal, data lama tetap dipakai."""
    baru = Recommender(load_dataframe(), load_referensi())
    app.state.recommender = baru
    app.state.dimuat_pada = time.time()
    return baru


def _pembaruan_berkala(app: FastAPI, menit: int):
    while not app.state.berhenti.wait(menit * 60):
        try:
            rec = _muat(app)
            log.info("data diperbarui otomatis: %s parfum", len(rec.df))
        except Exception:   # noqa: BLE001
            log.exception("pembaruan data gagal, memakai data sebelumnya")


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not config.API_KEY:
        raise RuntimeError("API_KEY belum diisi di file .env")
    app.state.berhenti = threading.Event()
    _muat(app)
    app.state.intent = IntentClassifier()
    app.state.sessions = SessionStore(config.SESSION_TTL_MINUTES)
    if config.DATA_SOURCE == "postgres" and config.RELOAD_MINUTES > 0:
        threading.Thread(target=_pembaruan_berkala, args=(app, config.RELOAD_MINUTES), daemon=True).start()
    yield
    app.state.berhenti.set()


app = FastAPI(title="AI Chatbot Parfum", lifespan=lifespan)


def verifikasi_api_key(x_api_key: str = Header(None)):
    if not x_api_key or not secrets.compare_digest(x_api_key, config.API_KEY):
        raise HTTPException(status_code=401, detail="API key tidak valid")


@app.get("/health")
def health(request: Request):
    rec = request.app.state.recommender
    return {"status": "ok", "jumlah_parfum": len(rec.df), "jumlah_pembanding": len(rec.ref),
            "data_dimuat_detik_lalu": int(time.time() - request.app.state.dimuat_pada)}


@app.post("/api/chat", response_model=ChatResponse, dependencies=[Depends(verifikasi_api_key)])
def chat(req: ChatRequest, request: Request):
    pesan = " ".join(req.message.split())
    if not pesan:
        raise HTTPException(status_code=422, detail="Pesan kosong")
    sesi = request.app.state.sessions.get(req.session_id, request.app.state.recommender)
    sesi.intent = request.app.state.intent   # classifier dipakai bersama oleh semua sesi
    try:
        with sesi.lock:   # satu sesi diproses bergiliran
            hasil = sesi.proses_pesan(pesan)
    except Exception:   # noqa: BLE001  jangan sampai pengguna melihat error 500
        log.exception("gagal memproses pesan (sesi=%s)", req.session_id[:8])
        return BALASAN_ERROR
    if hasil.get("recommendations") is None and "belum nangkep" in hasil["reply"]:
        log.info("tidak dipahami: %r", pesan[:120])   # bahan perbaikan Mincy
    return hasil


@app.post("/api/reload", dependencies=[Depends(verifikasi_api_key)])
def reload_data(request: Request):
    """Dipanggil backend setelah data parfum di database berubah (juga otomatis berkala)."""
    rec = _muat(request.app)
    return {"status": "reloaded", "jumlah_parfum": len(rec.df), "jumlah_pembanding": len(rec.ref)}
