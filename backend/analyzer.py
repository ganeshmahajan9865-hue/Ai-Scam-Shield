import re
from typing import Literal
from urllib.parse import urlparse

from backend.schemas import LinkItem, ReasonItem, ScanResponse

ScanType = Literal["message", "website", "email", "offer"]

TEXT_RULES = [
    (
        re.compile(
            r"\b(urgent|immediately|right now|within \d+ ?(min|mins|minute|minutes|hour|hours)|today only|last chance|expires)\b|लगेच|तुरंत|अभी",
            re.IGNORECASE,
        ),
        25,
        "Urgency",
        "high",
        "It tries to rush you. Scammers do this so you don’t stop and think.",
    ),
    (
        re.compile(
            r"\b(blocked|suspended|deactivated|freeze|frozen|legal action|arrest|police case)\b|बंद होणार|बंद हो",
            re.IGNORECASE,
        ),
        22,
        "Threat",
        "high",
        "It threatens you, for example saying your account will be closed or legal action will be taken.",
    ),
    (
        re.compile(
            r"\b(otp|pin|cvv|password|card number|passcode)\b|आधार|पासवर्ड",
            re.IGNORECASE,
        ),
        30,
        "Credential",
        "high",
        "It asks for private details like an OTP, PIN or password. Real companies never do this.",
    ),
    (
        re.compile(
            r"\b(kyc|verify your|update your (account|details)|confirm your (account|identity))\b|बँक|बैंक|खाते|खाता",
            re.IGNORECASE,
        ),
        18,
        "Impersonation",
        "warn",
        "It asks you to “verify” or update account details, a very common trick.",
    ),
    (
        re.compile(
            r"\b(registration fees?|processing fees?|clearance fees?|security fees?|pay (only )?(rs\.?|₹|inr)?\s?\d+|refundable|advance)\b|pay ₹|pay rs",
            re.IGNORECASE,
        ),
        38,
        "Fee trap",
        "high",
        "It asks you to pay money first. Real jobs and prizes don’t.",
    ),
    (
        re.compile(
            r"\b(you (have )?won|winner|lottery|lucky draw|prize|free (iphone|gift|money)|cashback)\b|₹\s?\d[\d,]*\s?(lakh|free)",
            re.IGNORECASE,
        ),
        26,
        "Bait",
        "high",
        "It promises a prize or free money you never asked for.",
    ),
    (
        re.compile(
            r"\b(work from home|earn ₹?\s?\d+.*(daily|per day|weekly)|no experience|guaranteed (return|profit)|double your money|risk[- ]free|crypto|trading tips)\b",
            re.IGNORECASE,
        ),
        28,
        "Fake offer",
        "warn",
        "It promises easy, unrealistic earnings.",
    ),
    (
        re.compile(
            r"\b(gift card|western union|send money to|transfer to this|upi (id|pin)|scan (this )?qr|i am (calling )?from (the )?(bank|police|customs))\b",
            re.IGNORECASE,
        ),
        24,
        "Payment trap",
        "high",
        "It asks for an unusual payment or pretends to be an official.",
    ),
    (
        re.compile(
            r"\b(dear (customer|user|sir|madam)|click here|tap here|download (the )?(apk|app))\b",
            re.IGNORECASE,
        ),
        10,
        "Generic lure",
        "warn",
        "The wording is vague and pushes you to click or install something.",
    ),
]

URL_RE = re.compile(r"(https?://[^\s<>\"')]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)+/[^\s]*)", re.IGNORECASE)
BARE_DOMAIN_RE = re.compile(r"^[a-z0-9-]+(\.[a-z0-9-]+)+([:/?#][^\s]*)?$", re.IGNORECASE)
BAD_TLD_RE = re.compile(r"\.(xyz|top|click|live|icu|buzz|tk|ml|gq|cf|rest|work|shop|vip|loan)$", re.IGNORECASE)
SHORTENERS_RE = re.compile(r"(^|\.)(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|is\.gd)$", re.IGNORECASE)
OFFICIAL_DOMAINS_RE = re.compile(
    r"(^|\.)(sbi\.co\.in|onlinesbi\.sbi|hdfcbank\.com|icicibank\.com|axisbank\.com|paytm\.com|phonepe\.com|amazon\.in|amazon\.com|flipkart\.com|google\.com|apple\.com|microsoft\.com|netflix\.com|irctc\.co\.in|uidai\.gov\.in)$",
    re.IGNORECASE,
)
BRANDS = (
    "sbi", "hdfc", "icici", "axis", "paytm", "phonepe", "gpay",
    "amazon", "flipkart", "google", "apple", "microsoft", "netflix",
    "bank", "irctc", "uidai", "aadhaar",
)


def _inspect_links(text: str, reasons: list[ReasonItem], allow_bare_domain: bool) -> tuple[int, int, list[LinkItem]]:
    raw_urls = [m.group(0) for m in URL_RE.finditer(text)]
    if allow_bare_domain and not raw_urls:
        trimmed = text.strip()
        if BARE_DOMAIN_RE.match(trimmed):
            raw_urls = [trimmed]

    inspected: list[LinkItem] = []
    max_score = 0

    for raw in raw_urls[:5]:
        candidate = raw if re.match(r"^https?:", raw, re.IGNORECASE) else f"http://{raw}"
        try:
            parsed = urlparse(candidate)
        except ValueError:
            continue

        host = (parsed.hostname or "").lower()
        if not host:
            continue

        flags: list[str] = []
        s = 0

        if re.match(r"^\d+\.\d+\.\d+\.\d+$", host):
            s += 35
            flags.append("Numeric IP")
            reasons.append(ReasonItem(tag="Link risk", severity="high", msg="The link uses a number address instead of a normal website name."))

        if parsed.scheme.lower() == "http":
            s += 14
            flags.append("Unencrypted HTTP")
            reasons.append(ReasonItem(tag="Insecure", severity="warn", msg="The link is not on a secure connection (no padlock)."))

        if BAD_TLD_RE.search(host):
            s += 22
            tld = host.split(".")[-1]
            flags.append(f".{tld} TLD")
            reasons.append(ReasonItem(tag="Throwaway domain", severity="high", msg=f"The website ending (“.{tld}”) is often used by throwaway scam sites."))

        if "xn--" in host:
            s += 25
            flags.append("Look-alike characters")
            reasons.append(ReasonItem(tag="Spoofing", severity="high", msg="The website name uses look-alike characters to copy a real one."))

        if host.count("-") >= 2:
            s += 14
            flags.append("Many hyphens")
            reasons.append(ReasonItem(tag="Suspicious name", severity="warn", msg="The website name has many dashes, which is common in fake sites."))

        if SHORTENERS_RE.search(host):
            s += 18
            flags.append("Shortened URL")
            reasons.append(ReasonItem(tag="Hidden target", severity="warn", msg="The link is shortened, so you can’t see where it really goes."))

        if "@" in parsed.netloc:
            s += 25
            flags.append("@ redirect")
            reasons.append(ReasonItem(tag="Hidden target", severity="high", msg="The link hides its real destination using an @ sign."))

        if re.search(r"login|verify|secure|update|kyc|reward|claim|account|confirm", host + parsed.path, re.IGNORECASE):
            s += 16
            flags.append("Lure keyword")
            reasons.append(ReasonItem(tag="Phishing lure", severity="warn", msg="The link contains words like “login” or “verify” to look official."))

        is_official = bool(OFFICIAL_DOMAINS_RE.search(host))
        if any(b in host for b in BRANDS) and not is_official:
            s += 26
            flags.append("Brand impersonation")
            reasons.append(ReasonItem(tag="Impersonation", severity="high", msg="The website name looks like a well-known brand, but it isn’t their official address."))

        if len(host) > 35 or len(candidate) > 110:
            s += 8
            flags.append("Unusually long")
            reasons.append(ReasonItem(tag="Obfuscation", severity="warn", msg="The link is unusually long."))

        inspected.append(
            LinkItem(
                raw=raw,
                host=host,
                protocol=parsed.scheme.upper(),
                official=is_official,
                flags=flags,
                score=s,
            )
        )
        max_score = max(max_score, s)

    return min(max_score, 80), len(raw_urls), inspected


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
        for regex, weight, tag, severity, msg in TEXT_RULES:
            if regex.search(text):
                score += weight
                reasons.append(ReasonItem(tag=tag, severity=severity, msg=msg))

    link_score, url_count, inspected_links = _inspect_links(text, reasons, allow_bare_domain=(scan_type == "website"))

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
