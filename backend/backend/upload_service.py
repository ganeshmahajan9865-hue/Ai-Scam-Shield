"""Strict file upload validation for .txt, .eml, and .csv scan inputs."""

from pathlib import Path

from fastapi import HTTPException, UploadFile

MAX_UPLOAD_BYTES = 262_144  # 256 KB
MAX_EXTRACTED_CHARS = 10_000
ALLOWED_EXTENSIONS = {".txt", ".eml", ".csv"}
ALLOWED_MIME_TYPES = {
    "text/plain",
    "text/csv",
    "application/csv",
    "application/vnd.ms-excel",
    "message/rfc822",
    "application/octet-stream",
    "",
}
BLOCKED_MAGIC_PREFIXES = (
    b"MZ",
    b"\x7fELF",
    b"PK\x03\x04",
    b"%PDF-",
    b"\x89PNG",
    b"\xff\xd8\xff",
    b"GIF8",
    b"<!DOCTYPE html",
    b"<html",
    b"<script",
    b"<svg",
)


async def validate_and_extract_upload(upload: UploadFile) -> tuple[str, str, str]:
    """Validate uploaded file extension, MIME type, size, magic bytes, and UTF-8 text.

    Returns (sanitized_filename, extracted_text, inferred_channel).
    """
    raw_name = (upload.filename or "").replace("\x00", "").strip()
    safe_name = Path(raw_name).name
    if not safe_name:
        raise HTTPException(status_code=400, detail="Missing filename.")

    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=415,
            detail="Unsupported file type. Only .txt, .eml, and .csv text files are allowed.",
        )

    content_type = (upload.content_type or "").split(";")[0].strip().lower()
    if content_type and content_type not in ALLOWED_MIME_TYPES and not content_type.startswith("text/"):
        raise HTTPException(status_code=415, detail=f"Unsupported content type: {content_type}")

    raw_bytes = await upload.read(MAX_UPLOAD_BYTES + 1)
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Uploaded file exceeds the {MAX_UPLOAD_BYTES // 1024} KB limit.",
        )

    stripped_bytes = raw_bytes.lstrip()
    lower_head = stripped_bytes[:32].lower()
    for magic in BLOCKED_MAGIC_PREFIXES:
        if stripped_bytes.startswith(magic) or lower_head.startswith(magic.lower()):
            raise HTTPException(status_code=415, detail="Blocked executable, archive, or markup file signature.")

    if b"\x00" in raw_bytes:
        raise HTTPException(status_code=400, detail="Binary files or null bytes are not allowed.")

    try:
        decoded = raw_bytes.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise HTTPException(status_code=400, detail="Uploaded file must be valid UTF-8 plain text.") from exc

    text = decoded.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Uploaded file contains no readable text.")

    if len(text) > MAX_EXTRACTED_CHARS:
        text = text[:MAX_EXTRACTED_CHARS]

    inferred_channel = "email" if ext == ".eml" else "message"
    return safe_name, text, inferred_channel
