from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=100)
    message: str = Field(..., min_length=1, max_length=500)
    history: Optional[List[Message]] = []  # opsional, belum dipakai


class Recommendation(BaseModel):
    """Product card. Semua field di bawah product_id/brand/score bersifat opsional:
    hanya terisi kalau datanya memang ada di katalog."""
    product_id: int
    product_name: str
    brand: str
    main_accords: str = ""
    score: Optional[float] = None          # 0.0 - 1.0
    match_percent: Optional[int] = None    # 0 - 100, persen kemiripan/kecocokan
    gender: Optional[str] = None
    concentration: Optional[str] = None
    top_notes: Optional[str] = None
    middle_notes: Optional[str] = None
    base_notes: Optional[str] = None
    description: Optional[str] = None
    longevity: Optional[str] = None
    harga: Optional[Dict[str, int]] = None  # {"1ml": 13000, "2ml": ..., "5ml": ...}
    harga_mulai: Optional[int] = None
    image_filename: Optional[str] = None
    image_url: Optional[str] = None         # terisi kalau IMAGE_BASE_URL di-set
    stok_tersedia: Optional[bool] = None
    detail_url: Optional[str] = None        # terisi kalau PRODUCT_URL_TEMPLATE di-set
    reason: Optional[str] = None            # alasan produk direkomendasikan


class ChatResponse(BaseModel):
    reply: str
    recommendations: Optional[List[Recommendation]] = None
    suggestions: Optional[List[str]] = None      # opsi cepat (quick reply) untuk tombol di UI
    unknown_perfume: Optional[str] = None        # parfum yang disebut user tetapi datanya tidak dimiliki Mincy
    preferences: Optional[Dict[str, Any]] = None  # ringkasan preferensi yang Mincy pahami