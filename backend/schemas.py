from typing import Literal
from pydantic import BaseModel, Field, field_validator


MAX_TEXT_INPUT_LENGTH = 10_000
MAX_WEBSITE_INPUT_LENGTH = 2_048


class ScanRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=MAX_TEXT_INPUT_LENGTH, description="Content or URL to scan")
    language: Literal["en", "hi", "mr"] = Field(default="en", description="Explanation language")

    @field_validator("text")
    @classmethod
    def must_not_be_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("text must not be blank")
        return stripped


class ReasonItem(BaseModel):
    tag: str
    severity: Literal["high", "warn", "safe"]
    msg: str


class LinkItem(BaseModel):
    raw: str
    host: str
    protocol: str
    official: bool
    flags: list[str]
    score: int
    domain_age_days: int | None = None
    known_bad_source: str | None = None


class HighlightSpan(BaseModel):
    start: int
    end: int
    severity: Literal["high", "warn", "safe"]


class SignalCheck(BaseModel):
    key: Literal["ml", "language", "url", "threat_lists"]
    label: str
    status: Literal["available", "unavailable"]
    score: int | None = None
    base_weight: float
    effective_weight: float
    detail: str


class ExplanationData(BaseModel):
    summary: str
    next_steps: list[str]
    language: Literal["en", "hi", "mr"]
    source: Literal["gemini", "fallback"]


class ScanResponse(BaseModel):
    score: int = Field(..., ge=0, le=100)
    level: Literal["safe", "warning", "danger"]
    title: str
    subtitle: str
    icon: str
    category: str
    reasons: list[ReasonItem]
    actions: list[str]
    links: list[LinkItem] = []
    signals: list[SignalCheck] = []
    highlights: list[HighlightSpan] = []
    explanation: ExplanationData | None = None
    extracted_text: str | None = None
