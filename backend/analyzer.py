"""Compatibility wrapper delegating scan analysis to backend.risk_engine."""

from backend.risk_engine import ScanType, combine_risk_scores
from backend.schemas import ScanResponse


def analyze_scan(text: str, scan_type: ScanType) -> ScanResponse:
    """Run the multi-signal risk engine for the given scan channel."""
    return combine_risk_scores(text, scan_type)
