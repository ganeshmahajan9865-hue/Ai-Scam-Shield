import importlib.util
import os
import sys
import types
from pathlib import Path

_THIS_DIR = Path(__file__).resolve().parent
_REPO_ROOT = _THIS_DIR.parent
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))
if importlib.util.find_spec("backend") is None:
    if str(_THIS_DIR) not in sys.path:
        sys.path.insert(0, str(_THIS_DIR))
    _backend_pkg = types.ModuleType("backend")
    _backend_pkg.__path__ = [str(_THIS_DIR)]
    sys.modules["backend"] = _backend_pkg

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from backend.analyzer import ScanType, analyze_scan
from backend.explanation_service import LanguageCode
from backend.media_service import extract_text_from_screenshot, transcribe_voice_audio
from backend.schemas import MAX_WEBSITE_INPUT_LENGTH, ScanRequest, ScanResponse
from backend.security import SecurityMiddleware
from backend.upload_service import validate_and_extract_upload

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://localhost:5173",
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

app = FastAPI(title="ScamShield AI Backend", version="0.2.0")

app.add_middleware(SecurityMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[*DEFAULT_ORIGINS, *extra_origins],
    allow_origin_regex=r"^(chrome-extension://[a-z]{32}|https://ai-scam-shield(-[a-z0-9-]+)?\.vercel\.app)$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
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
    if scan_type == "website" and len(payload.text) > MAX_WEBSITE_INPUT_LENGTH:
        raise HTTPException(
            status_code=422,
            detail=f"Website URL must be {MAX_WEBSITE_INPUT_LENGTH} characters or fewer.",
        )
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


@app.post("/scan/voice", response_model=ScanResponse)
def scan_voice(payload: ScanRequest) -> ScanResponse:
    return _handle_scan("voice", payload)


@app.post("/scan/upload", response_model=ScanResponse)
async def scan_upload(
    file: UploadFile = File(...),
    channel: ScanType | None = Form(default=None),
    language: LanguageCode = Form(default="en"),
) -> ScanResponse:
    """Validate an uploaded .txt/.eml/.csv file and scan its extracted UTF-8 text."""
    _, extracted_text, inferred_channel = await validate_and_extract_upload(file)
    effective_channel: ScanType = channel or inferred_channel
    res = analyze_scan(extracted_text, effective_channel, language=language)
    res.extracted_text = extracted_text
    return res


@app.post("/scan/screenshot", response_model=ScanResponse)
async def scan_screenshot(
    file: UploadFile = File(...),
    channel: ScanType = Form(default="message"),
    language: LanguageCode = Form(default="en"),
) -> ScanResponse:
    """Validate an uploaded screenshot image, extract text via Gemini OCR, and scan it."""
    _, extracted_text = await extract_text_from_screenshot(file)
    res = analyze_scan(extracted_text, channel, language=language)
    res.extracted_text = extracted_text
    return res


@app.post("/scan/voice-audio", response_model=ScanResponse)
async def scan_voice_audio(
    file: UploadFile = File(...),
    language: LanguageCode = Form(default="en"),
) -> ScanResponse:
    """Validate an uploaded voice-call recording, transcribe it, and scan for voice scam signs."""
    _, transcript = await transcribe_voice_audio(file)
    res = analyze_scan(transcript, "voice", language=language)
    res.extracted_text = transcript
    return res
