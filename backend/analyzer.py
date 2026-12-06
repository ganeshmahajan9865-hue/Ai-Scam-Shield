import re
from typing import Literal

from backend.nlp_service import check_text_rules
from backend.schemas import ReasonItem, ScanResponse
from backend.url_service import BRANDS, OFFICIAL_DOMAINS_RE, inspect_links

ScanType = Literal["message", "website", "email", "offer"]


def _infer_category(reasons: list[ReasonItem], scan_type: ScanType, score: int) -> str:
    if score < 30:
        return "Low Risk"
    tags = {r.tag for r in reasons}
    if "Credential" in tags or "Impersonation" in tags:
        return "Phishing / Impersonation"
    if "Fee trap" in tags or "Fake offer" in tags:
        return "Job / Advance-Fee Scam"
    if "Bait" in tags:
        return "Prize / Lottery Bait"
    if scan_type == "website":
        return "Suspicious Link"
    return "Social Engineering"


def analyze_scan(text: str, scan_type: ScanType) -> ScanResponse:
    """Run baseline rule-based scam & URL scoring for a given scan channel."""
    score = 0.0
    reasons: list[ReasonItem] = []

    if scan_type != "website":
        rule_result = check_text_rules(text)
        score += rule_result.score
        reasons.extend(rule_result.reasons)

    link_score, url_count, inspected_links = inspect_links(text, reasons, allow_bare_domain=(scan_type == "website"))

    if scan_type == "website" and url_count == 0:
        reasons.append(
            ReasonItem(
                tag="Format",
                severity="warn",
                msg="This doesn’t look like a website link. Check that you pasted the full address.",
            )
        )

    score = min(100.0, float(link_score) if scan_type == "website" else score + link_score * 0.6)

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

    final_score = round(min(100.0, score))

    if final_score >= 60:
        level: Literal["safe", "warning", "danger"] = "danger"
    elif final_score >= 30:
        level = "warning"
    else:
        level = "safe"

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
        category=_infer_category(deduped_reasons, scan_type, final_score),
        reasons=deduped_reasons,
        actions=actions,
        links=inspected_links,
    )
