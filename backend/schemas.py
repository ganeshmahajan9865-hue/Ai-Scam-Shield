from typing import Literal
from pydantic import BaseModel, Field, field_validator


class ScanRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=20000, description="Content or URL to scan")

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


class ScanResponse(BaseModel):
    score: int = Field(..., ge=0, le=100)
    level: Literal["safe", "warning", "danger"]
    category: str
    reasons: list[ReasonItem]
    actions: list[str]
    links: list[LinkItem] = []
