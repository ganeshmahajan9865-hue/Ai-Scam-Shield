"""Weighted multi-signal risk engine combining ML, language rules, URL inspection, and threat lists."""

import os
import re
from functools import lru_cache
from pathlib import Path
from typing import Literal

import joblib

from backend.nlp_service import check_text_rules
from backend.schemas import (
    HighlightSpan,
    LinkItem,
    ReasonItem,
    ScanResponse,
    SignalCheck,
)
from backend.url_service import (
    BRANDS,
    OFFICIAL_DOMAINS_RE,
    _load_phishtank_set,
    inspect_links,
)

ScanType = Literal["message", "website", "email", "offer"]

MODEL_PATH = Path(__file__).resolve().parent / "models" / "message_model.joblib"

BASE_WEIGHTS = {
    "ml": 0.35,
    "language": 0.25,
    "url": 0.25,
    "threat_lists": 0.15,
}


@lru_cache(maxsize=1)
def _load_message_model():
    if not MODEL_PATH.exists():
        return None
    try:
        return joblib.load(MODEL_PATH)
    except Exception:
        return None


def _score_ml(text: str, scan_type: ScanType) -> tuple[int | None, str]:
    if scan_type != "message":
        return None, f"Unavailable (message ML model not applied to {scan_type} checks)"
    model = _load_message_model()
    if model is None:
        return None, "Unavailable (trained message model not found)"
    try:
        prob = float(model.predict_proba([text])[0][1])
        score = round(min(100.0, max(0.0, prob * 100.0)))
        return score, "TF-IDF + Logistic Regression spam probability"
    except Exception:
        return None, "Unavailable (ML inference failed)"


def _score_language(
    text: str,
    scan_type: ScanType,
) -> tuple[int | None, str, list[ReasonItem], list[HighlightSpan]]:
    if scan_type == "website":
        return None, "Unavailable (website link check parses URL only)", [], []

    rule_result = check_text_rules(text)
    score = float(rule_result.score)
    reasons = list(rule_result.reasons)
    highlights = [
        HighlightSpan(start=h.start, end=h.end, severity=h.severity)
        for h in rule_result.highlights
    ]

    if scan_type == "email":
        sender_match = re.search(r"from:\s*[^\n<]*<?([^\s>@]+@([^\s>]+))", text, re.IGNORECASE)
        if sender_match:
            domain = sender_match.group(2).lower()
            if (
                re.search(r"free|mail\.|alert|support|secure|bank", domain)
                and any(b in text.lower() or b in domain for b in BRANDS)
                and not OFFICIAL_DOMAINS_RE.search(domain)
            ):
                score += 15
                reasons.append(
                    ReasonItem(
                        tag="Sender mismatch",
                        severity="high",
                        msg="The sender’s address doesn’t match the company it claims to be from.",
                    )
                )
        if re.search(r"attachment|\.zip|\.exe|\.apk|invoice attached", text, re.IGNORECASE):
            score += 15
            reasons.append(
                ReasonItem(
                    tag="Attachment",
                    severity="high",
                    msg="It mentions an attachment. Don’t open attachments you didn’t expect.",
                )
            )

    return round(min(100.0, score)), "Urgency, threat, credential, fee, and bait rules", reasons, highlights


def _score_urls_and_threats(
    text: str,
    scan_type: ScanType,
    reasons: list[ReasonItem],
    highlights: list[HighlightSpan],
    enable_network_lookups: bool | None = None,
) -> tuple[int | None, str, int | None, str, list[LinkItem]]:
    if enable_network_lookups is None:
        enable_network_lookups = os.getenv("SCAN_EXTERNAL_LOOKUPS", "true").lower() != "false"

    url_reasons: list[ReasonItem] = []
    _, url_count, inspected_links = inspect_links(
        text,
        url_reasons,
        allow_bare_domain=(scan_type == "website"),
        enable_network_lookups=enable_network_lookups,
    )

    if url_count == 0 or not inspected_links:
        if scan_type == "website":
            reasons.append(
                ReasonItem(
                    tag="Format",
                    severity="warn",
                    msg="This doesn’t look like a website link. Check that you pasted the full address.",
                )
            )
            return 0, "No valid URL structure found", None, "Unavailable (no valid URL to look up)", []
        return None, "Unavailable (no link found in text)", None, "Unavailable (no link found in text)", []

    # Separate lexical/domain-age score from threat-list hits so each signal scores independently
    lexical_scores: list[int] = []
    threat_hit = False
    threat_sources: list[str] = []

    for item in inspected_links:
        base_link_score = item.score
        if item.known_bad_source:
            threat_hit = True
            threat_sources.append(item.known_bad_source)
            # Strip the +60 known-bad bonus when computing pure structural URL score
            base_link_score = max(0, item.score - 60)
        lexical_scores.append(min(100, base_link_score))

        if item.score > 0:
            idx = text.find(item.raw)
            while idx != -1:
                highlights.append(
                    HighlightSpan(
                        start=idx,
                        end=idx + len(item.raw),
                        severity="high" if item.score >= 25 else "warn",
                    )
                )
                idx = text.find(item.raw, idx + len(item.raw))

    reasons.extend(url_reasons)
    url_score = max(lexical_scores)

    has_phishtank = len(_load_phishtank_set()) > 0
    has_safe_browsing = enable_network_lookups and bool(os.getenv("GOOGLE_SAFE_BROWSING_API_KEY", "").strip())

    if not has_phishtank and not has_safe_browsing:
        threat_score = None
        threat_detail = "Unavailable (PhishTank dataset and Safe Browsing key not active)"
    elif threat_hit:
        threat_score = 100
        threat_detail = f"Matched known threat list ({', '.join(sorted(set(threat_sources)))})"
    else:
        threat_score = 0
        active_lists = []
        if has_phishtank:
            active_lists.append("PhishTank")
        if has_safe_browsing:
            active_lists.append("Safe Browsing")
        threat_detail = f"No match across {', '.join(active_lists)}"

    return url_score, "Lexical, brand spoofing, and domain age checks", threat_score, threat_detail, inspected_links


def _infer_category(reasons: list[ReasonItem], scan_type: ScanType, score: int) -> str:
    if score < 30:
        return "Low Risk"
    tags = {r.tag for r in reasons}
    if "Known phishing" in tags or "Safe Browsing" in tags:
        return "Known Phishing / Threat"
    if "Credential" in tags or "Impersonation" in tags:
        return "Phishing / Impersonation"
    if "Fee trap" in tags or "Fake offer" in tags:
        return "Job / Advance-Fee Scam"
    if "Bait" in tags:
        return "Prize / Lottery Bait"
    if scan_type == "website":
        return "Suspicious Link"
    return "Social Engineering"


def combine_risk_scores(
    text: str,
    scan_type: ScanType,
    enable_network_lookups: bool | None = None,
) -> ScanResponse:
    """Compute ML, language, URL, and threat-list scores, re-weighting unavailable checks."""
    reasons: list[ReasonItem] = []
    highlights: list[HighlightSpan] = []

    ml_score, ml_detail = _score_ml(text, scan_type)
    lang_score, lang_detail, lang_reasons, lang_highlights = _score_language(text, scan_type)
    reasons.extend(lang_reasons)
    highlights.extend(lang_highlights)

    url_score, url_detail, threat_score, threat_detail, inspected_links = _score_urls_and_threats(
        text,
        scan_type,
        reasons,
        highlights,
        enable_network_lookups=enable_network_lookups,
    )

    raw_signals = [
        ("ml", "ML model", ml_score, ml_detail),
        ("language", "Language rules", lang_score, lang_detail),
        ("url", "URL inspection", url_score, url_detail),
        ("threat_lists", "Threat lists", threat_score, threat_detail),
    ]

    available_weight_sum = sum(
        BASE_WEIGHTS[key] for key, _, val, _ in raw_signals if val is not None
    )

    signals: list[SignalCheck] = []
    weighted_total = 0.0
    for key, label, val, detail in raw_signals:
        base_w = BASE_WEIGHTS[key]
        if val is None or available_weight_sum == 0:
            signals.append(
                SignalCheck(
                    key=key,
                    label=label,
                    status="unavailable",
                    score=None,
                    base_weight=base_w,
                    effective_weight=0.0,
                    detail=detail,
                )
            )
        else:
            eff_w = base_w / available_weight_sum
            weighted_total += val * eff_w
            signals.append(
                SignalCheck(
                    key=key,
                    label=label,
                    status="available",
                    score=val,
                    base_weight=base_w,
                    effective_weight=round(eff_w, 4),
                    detail=detail,
                )
            )

    combined = weighted_total

    # Prevent high-confidence individual detectors from being diluted below warning/danger
    if threat_score == 100:
        combined = max(combined, 85.0)
    peak_detector = max((val for _, _, val, _ in raw_signals if val is not None), default=0)
    if peak_detector >= 80:
        combined = max(combined, peak_detector * 0.85)

    final_score = round(min(100.0, max(0.0, combined)))

    if final_score >= 60:
        level: Literal["safe", "warning", "danger"] = "danger"
        verdict_title = "Very likely a scam"
        verdict_subtitle = "Several warning signs found. Don’t respond or click anything."
        verdict_icon = "gpp_bad"
    elif final_score >= 30:
        level = "warning"
        verdict_title = "Be careful"
        verdict_subtitle = "Some warning signs found. Check with the real company before you act."
        verdict_icon = "warning"
    else:
        level = "safe"
        verdict_title = "No major warning signs found"
        verdict_subtitle = "This doesn’t look risky, but stay careful. We can’t catch everything."
        verdict_icon = "verified_user"

    if ml_score is not None and ml_score >= 65 and not reasons:
        reasons.append(
            ReasonItem(
                tag="AI model",
                severity="warn",
                msg="The wording pattern closely resembles known scam or spam messages.",
            )
        )

    if not reasons and level == "safe":
        reasons.append(
            ReasonItem(
                tag="Clean",
                severity="safe",
                msg="We didn’t find rushing, threats, payment requests or odd links.",
            )
        )

    deduped_reasons: list[ReasonItem] = []
    seen_msgs: set[str] = set()
    for reason in reasons:
        if reason.msg not in seen_msgs:
            seen_msgs.add(reason.msg)
            deduped_reasons.append(reason)

    if level == "safe":
        actions = [
            "Still, only click links from people you know and trust.",
            "Never share an OTP, PIN or password.",
            "When unsure, call the company using the number on its official website.",
        ]
    else:
        actions = [
            "Don’t click the link or open any attachment.",
            "Never share your OTP, PIN or password.",
            "Don’t pay anything to “unlock” a job, prize or account.",
            "Contact the company using the number on its official website or card.",
            "Block the sender and report it at cybercrime.gov.in or call 1930.",
        ]
        if scan_type == "website":
            actions.insert(0, "Don’t enter any personal or bank details on this website.")

    return ScanResponse(
        score=final_score,
        level=level,
        title=verdict_title,
        subtitle=verdict_subtitle,
        icon=verdict_icon,
        category=_infer_category(deduped_reasons, scan_type, final_score),
        reasons=deduped_reasons,
        actions=actions,
        links=inspected_links,
        signals=signals,
        highlights=highlights,
    )
