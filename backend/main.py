import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.analyzer import ScanType, analyze_scan
from backend.schemas import ScanRequest, ScanResponse

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
]

extra_origins = [
    origin.strip()
    for origin in os.getenv("FRONTEND_ORIGINS", "").split(",")
    if origin.strip()
]

app = FastAPI(title="ScamShield AI Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[*DEFAULT_ORIGINS, *extra_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    """Return configuration readiness without exposing secret values."""
    return {
        "status": "ok",
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY")),
        "supabase_configured": bool(
            os.getenv("SUPABASE_URL")
            and (os.getenv("SUPABASE_PUBLISHABLE_KEY") or os.getenv("SUPABASE_ANON_KEY"))
        ),
        "project_number": os.getenv("GEMINI_PROJECT_NUMBER", ""),
    }


def _handle_scan(scan_type: ScanType, payload: ScanRequest) -> ScanResponse:
    return analyze_scan(payload.text, scan_type, language=payload.language)


@app.post("/scan/message", response_model=ScanResponse)
def scan_message(payload: ScanRequest) -> ScanResponse:
    return _handle_scan("message", payload)


@app.post("/scan/website", response_model=ScanResponse)
def scan_website(payload: ScanRequest) -> ScanResponse:
    return _handle_scan("website", payload)


@app.post("/scan/email", response_model=ScanResponse)
def scan_email(payload: ScanRequest) -> ScanResponse:
    return _handle_scan("email", payload)


@app.post("/scan/offer", response_model=ScanResponse)
def scan_offer(payload: ScanRequest) -> ScanResponse:
    return _handle_scan("offer", payload)
