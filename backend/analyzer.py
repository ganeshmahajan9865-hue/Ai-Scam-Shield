"""Compatibility wrapper delegating scan analysis to backend.risk_engine."""

from backend.explanation_service import LanguageCode
from backend.risk_engine import ScanType, combine_risk_scores
from backend.schemas import ScanResponse


def analyze_scan(text: str, scan_type: ScanType, language: LanguageCode = "en") -> ScanResponse:
    """Run the multi-signal risk engine for the given scan channel."""
    return combine_risk_scores(text, scan_type, language=language)
