"""Validated screenshot OCR and voice-call audio transcription using Gemini multimodal."""

import os
from pathlib import Path

from fastapi import HTTPException, UploadFile
from google import genai
from google.genai import types

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"

MAX_IMAGE_BYTES = 4 * 1024 * 1024  # 4 MB
MAX_AUDIO_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_EXTRACTED_CHARS = 10_000

ALLOWED_IMAGE_TYPES: dict[str, str] = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}

ALLOWED_AUDIO_TYPES: dict[str, str] = {
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
    ".m4a": "audio/mp4",
    ".ogg": "audio/ogg",
    ".webm": "audio/webm",
}


def _detect_image_magic(raw: bytes, ext: str) -> bool:
    if ext == ".png":
        return raw.startswith(b"\x89PNG\r\n\x1a\n")
    if ext in {".jpg", ".jpeg"}:
        return raw.startswith(b"\xff\xd8\xff")
    if ext == ".webp":
        return raw.startswith(b"RIFF") and raw[8:12] == b"WEBP"
    return False


def _detect_audio_magic(raw: bytes, ext: str) -> bool:
    if ext == ".wav":
        return raw.startswith(b"RIFF") and raw[8:12] == b"WAVE"
    if ext == ".mp3":
        return raw.startswith(b"ID3") or (len(raw) >= 2 and raw[0] == 0xFF and (raw[1] & 0xE0) == 0xE0)
    if ext == ".m4a":
        return len(raw) >= 12 and raw[4:8] == b"ftyp"
    if ext == ".ogg":
        return raw.startswith(b"OggS")
    if ext == ".webm":
        return raw.startswith(b"\x1a\x45\xdf\xa3")
    return False


def _get_gemini_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(status_code=503, detail="Gemini API key is not configured for OCR/audio transcription.")
    return genai.Client(api_key=api_key)


async def extract_text_from_screenshot(upload: UploadFile) -> tuple[str, str]:
    """Validate an uploaded screenshot image and extract visible text with Gemini OCR."""
    raw_name = (upload.filename or "").replace("\x00", "").strip()
    safe_name = Path(raw_name).name
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=415, detail="Only .png, .jpg, .jpeg, and .webp screenshots are allowed.")

    raw_bytes = await upload.read(MAX_IMAGE_BYTES + 1)
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded screenshot is empty.")
    if len(raw_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Screenshot exceeds the 4 MB limit.")
    if not _detect_image_magic(raw_bytes, ext):
        raise HTTPException(status_code=415, detail="Invalid or corrupted image file signature.")

    mime_type = ALLOWED_IMAGE_TYPES[ext]
    client = _get_gemini_client()
    model_name = os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip() or DEFAULT_GEMINI_MODEL

    try:
        resp = client.models.generate_content(
            model=model_name,
            contents=[
                types.Part.from_bytes(data=raw_bytes, mime_type=mime_type),
                (
                    "Transcribe ONLY the visible text, URLs, phone numbers, and sender headers shown in this screenshot. "
                    "Do not add commentary or explanations. If no readable text is present, reply with exactly NONE."
                ),
            ],
        )
        extracted = (resp.text or "").strip()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Screenshot OCR failed: {exc}") from exc

    if not extracted or extracted.upper() == "NONE":
        raise HTTPException(status_code=422, detail="No readable text was found in this screenshot.")

    return safe_name, extracted[:MAX_EXTRACTED_CHARS]


async def transcribe_voice_audio(upload: UploadFile) -> tuple[str, str]:
    """Validate an uploaded voice-call recording and transcribe speech with Gemini."""
    raw_name = (upload.filename or "").replace("\x00", "").strip()
    safe_name = Path(raw_name).name
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_AUDIO_TYPES:
        raise HTTPException(status_code=415, detail="Only .wav, .mp3, .m4a, .ogg, and .webm audio files are allowed.")

    raw_bytes = await upload.read(MAX_AUDIO_BYTES + 1)
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    if len(raw_bytes) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Audio file exceeds the 5 MB limit.")
    if not _detect_audio_magic(raw_bytes, ext):
        raise HTTPException(status_code=415, detail="Invalid or corrupted audio file signature.")

    mime_type = ALLOWED_AUDIO_TYPES[ext]
    client = _get_gemini_client()
    model_name = os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip() or DEFAULT_GEMINI_MODEL

    try:
        resp = client.models.generate_content(
            model=model_name,
            contents=[
                types.Part.from_bytes(data=raw_bytes, mime_type=mime_type),
                (
                    "Transcribe the spoken words in this phone call recording accurately as plain text. "
                    "Do not add commentary. If no speech is audible, reply with exactly NONE."
                ),
            ],
        )
        transcript = (resp.text or "").strip()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Audio transcription failed: {exc}") from exc

    if not transcript or transcript.upper() == "NONE":
        raise HTTPException(status_code=422, detail="No clear speech was detected in this audio recording.")

    return safe_name, transcript[:MAX_EXTRACTED_CHARS]
