"""Safe URL inspection service (lexical checks, domain age via RDAP/WHOIS, PhishTank/Safe Browsing, SSRF guard).

Never opens the user's link from the server: all user URL checks parse text only.
Outbound reputation/WHOIS queries only contact trusted registry/API endpoints and include an SSRF guard.
"""

import csv
import ipaddress
import os
import re
import socket
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlparse

import requests

from backend.schemas import LinkItem, ReasonItem

ROOT_DIR = Path(__file__).resolve().parent.parent
PHISHTANK_RAW_CSV = ROOT_DIR / "data" / "raw" / "phishtank_online_valid.csv"

URL_RE = re.compile(r"(https?://[^\s<>\"')]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)+/[^\s]*)", re.IGNORECASE)
BARE_DOMAIN_RE = re.compile(r"^[a-z0-9-]+(\.[a-z0-9-]+)+([:/?#][^\s]*)?$", re.IGNORECASE)
BAD_TLD_RE = re.compile(
    r"\.(xyz|top|click|live|icu|buzz|tk|ml|gq|cf|rest|work|shop|vip|loan|cam|cfd|sbs|support)$",
    re.IGNORECASE,
)
SHORTENERS_RE = re.compile(
    r"(^|\.)(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|is\.gd|goo\.gl|ow\.ly|shorturl\.at|tiny\.cc)$",
    re.IGNORECASE,
)
OFFICIAL_DOMAINS_RE = re.compile(
    r"(^|\.)(sbi\.co\.in|onlinesbi\.sbi|hdfcbank\.com|icicibank\.com|axisbank\.com|paytm\.com|phonepe\.com|amazon\.in|amazon\.com|flipkart\.com|google\.com|apple\.com|microsoft\.com|netflix\.com|irctc\.co\.in|uidai\.gov\.in|cybercrime\.gov\.in|npci\.org\.in)$",
    re.IGNORECASE,
)
BRANDS = (
    "sbi", "hdfc", "icici", "axis", "paytm", "phonepe", "gpay",
    "amazon", "flipkart", "google", "apple", "microsoft", "netflix",
    "bank", "irctc", "uidai", "aadhaar", "paypal",
)
LOOKALIKE_BRANDS = (
    "google", "apple", "microsoft", "amazon", "paypal", "paytm",
    "phonepe", "hdfcbank", "icicibank", "onlinesbi", "flipkart", "netflix",
)

MULTI_PART_TLDS = {"co.in", "gov.in", "org.in", "ac.in", "net.in", "co.uk", "org.uk", "com.au"}
RESERVED_TEST_SUFFIXES = (".local", ".internal", ".localhost", ".example", ".test", ".invalid")
CGNAT_NET = ipaddress.ip_network("100.64.0.0/10")


class SSRFBlockedError(ValueError):
    """Raised if an outbound URL targets an internal, loopback, or reserved IP range."""


def is_internal_ip(ip_str: str) -> bool:
    """Return True if the IP is loopback, private, link-local, CGNAT, multicast, or reserved."""
    try:
        addr = ipaddress.ip_address(ip_str.strip("[]"))
    except ValueError:
        return False

    if (
        addr.is_private
        or addr.is_loopback
        or addr.is_link_local
        or addr.is_multicast
        or addr.is_reserved
        or addr.is_unspecified
    ):
        return True

    if isinstance(addr, ipaddress.IPv4Address) and addr in CGNAT_NET:
        return True

    return False


def is_internal_host(host: str) -> bool:
    """Return True for localhost, internal suffixes, or internal/reserved IP literals."""
    h = host.strip().lower().rstrip(".")
    if not h:
        return True
    if h in {"localhost", "metadata.google.internal"}:
        return True
    if any(h.endswith(sfx) for sfx in RESERVED_TEST_SUFFIXES):
        return True
    return is_internal_ip(h)


def assert_safe_outbound_url(url: str) -> str:
    """Validate that an outbound URL is HTTP(S) and does not resolve to an internal IP (SSRF guard)."""
    parsed = urlparse(url)
    if parsed.scheme.lower() not in {"http", "https"}:
        raise SSRFBlockedError(f"Unsupported URL scheme: {parsed.scheme}")
    host = (parsed.hostname or "").lower()
    if is_internal_host(host):
        raise SSRFBlockedError(f"Blocked internal or reserved host: {host}")

    try:
        infos = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80), type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise SSRFBlockedError(f"Could not resolve host safely: {host}") from exc

    for info in infos:
        resolved_ip = info[4][0]
        if is_internal_ip(resolved_ip):
            raise SSRFBlockedError(f"Blocked DNS resolution to internal IP: {resolved_ip}")

    return url


def _normalize_homoglyphs(label: str) -> str:
    return (
        label.lower()
        .replace("0", "o")
        .replace("1", "l")
        .replace("3", "e")
        .replace("5", "s")
        .replace("@", "a")
        .replace("rn", "m")
        .replace("vv", "w")
    )


def _has_lookalike_brand(host: str, is_official: bool) -> bool:
    if is_official:
        return False
    if any(b in host for b in BRANDS):
        return True
    normalized = _normalize_homoglyphs(host.replace("-", ""))
    return any(b in normalized for b in LOOKALIKE_BRANDS)


def _registrable_domain(host: str) -> str:
    parts = [p for p in host.lower().strip(".").split(".") if p]
    if len(parts) <= 2:
        return ".".join(parts)
    if ".".join(parts[-2:]) in MULTI_PART_TLDS and len(parts) >= 3:
        return ".".join(parts[-3:])
    return ".".join(parts[-2:])


@lru_cache(maxsize=1)
def _load_phishtank_set() -> frozenset[str]:
    if not PHISHTANK_RAW_CSV.exists():
        return frozenset()
    urls: set[str] = set()
    with PHISHTANK_RAW_CSV.open("r", encoding="utf-8", errors="replace", newline="") as fh:
        for row in csv.DictReader(fh):
            u = (row.get("url") or "").strip().rstrip("/").lower()
            if u:
                urls.add(u)
    return frozenset(urls)


def check_phishtank(url: str) -> bool:
    """Check normalized URL against the local PhishTank verified phishing list."""
    known = _load_phishtank_set()
    if not known:
        return False
    norm = url.strip().rstrip("/").lower()
    if norm in known:
        return True
    if norm.startswith("http://"):
        return ("https://" + norm[7:]) in known
    if norm.startswith("https://"):
        return ("http://" + norm[8:]) in known
    return False


@lru_cache(maxsize=512)
def get_domain_age_days(host: str) -> int | None:
    """Query RDAP (WHOIS successor) for domain registration age in days without touching the user's host."""
    if is_internal_host(host) or re.match(r"^\d+\.\d+\.\d+\.\d+$", host):
        return None
    domain = _registrable_domain(host)
    if not domain or "." not in domain:
        return None
    try:
        resp = requests.get(
            f"https://rdap.org/domain/{domain}",
            headers={"User-Agent": "ScamShield-URL-Checker/1.0"},
            timeout=2.5,
        )
        if resp.status_code != 200:
            return None
        data = resp.json()
        for event in data.get("events", []):
            if event.get("eventAction") == "registration" and event.get("eventDate"):
                raw_dt = event["eventDate"].replace("Z", "+00:00")
                reg_dt = datetime.fromisoformat(raw_dt)
                if reg_dt.tzinfo is None:
                    reg_dt = reg_dt.replace(tzinfo=timezone.utc)
                return max(0, (datetime.now(timezone.utc) - reg_dt).days)
    except Exception:
        return None
    return None


@lru_cache(maxsize=256)
def check_google_safe_browsing(url: str) -> bool:
    """Query Google Safe Browsing v4 API if GOOGLE_SAFE_BROWSING_API_KEY is configured."""
    api_key = os.getenv("GOOGLE_SAFE_BROWSING_API_KEY", "").strip()
    if not api_key:
        return False
    endpoint = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}"
    payload = {
        "client": {"clientId": "scamshield", "clientVersion": "1.0.0"},
        "threatInfo": {
            "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": url}],
        },
    }
    try:
        resp = requests.post(endpoint, json=payload, timeout=2.5)
        if resp.status_code == 200:
            return bool(resp.json().get("matches"))
    except Exception:
        return False
    return False


def inspect_links(
    text: str,
    reasons: list[ReasonItem],
    allow_bare_domain: bool = False,
    enable_network_lookups: bool | None = None,
) -> tuple[int, int, list[LinkItem]]:
    """Parse URLs from text, score structural/brand/reputation risks, and never open the user's link."""
    if enable_network_lookups is None:
        enable_network_lookups = os.getenv("SCAN_EXTERNAL_LOOKUPS", "true").lower() != "false"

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
        age_days: int | None = None
        known_bad_source: str | None = None

        if is_internal_ip(host) or host in {"localhost", "metadata.google.internal"}:
            s += 40
            flags.append("Internal / private address")
            reasons.append(
                ReasonItem(
                    tag="Blocked target",
                    severity="high",
                    msg="The link points to an internal or local network address.",
                )
            )
        elif re.match(r"^\d+\.\d+\.\d+\.\d+$", host) or ":" in host:
            s += 35
            flags.append("Numeric IP")
            reasons.append(
                ReasonItem(
                    tag="Link risk",
                    severity="high",
                    msg="The link uses a number address instead of a normal website name.",
                )
            )

        if parsed.scheme.lower() == "http":
            s += 14
            flags.append("Missing HTTPS")
            reasons.append(
                ReasonItem(
                    tag="Insecure",
                    severity="warn",
                    msg="The link is not on a secure connection (no padlock).",
                )
            )

        if BAD_TLD_RE.search(host):
            s += 22
            tld = host.split(".")[-1]
            flags.append(f".{tld} TLD")
            reasons.append(
                ReasonItem(
                    tag="Throwaway domain",
                    severity="high",
                    msg=f"The website ending (“.{tld}”) is often used by throwaway scam sites.",
                )
            )

        if "xn--" in host:
            s += 25
            flags.append("Look-alike characters")
            reasons.append(
                ReasonItem(
                    tag="Spoofing",
                    severity="high",
                    msg="The website name uses look-alike characters to copy a real one.",
                )
            )

        if host.count("-") >= 2:
            s += 14
            flags.append("Many dashes")
            reasons.append(
                ReasonItem(
                    tag="Suspicious name",
                    severity="warn",
                    msg="The website name has many dashes, which is common in fake sites.",
                )
            )

        if SHORTENERS_RE.search(host):
            s += 18
            flags.append("Shortened link")
            reasons.append(
                ReasonItem(
                    tag="Hidden target",
                    severity="warn",
                    msg="The link is shortened, so you can’t see where it really goes.",
                )
            )

        if "@" in parsed.netloc:
            s += 25
            flags.append("@ redirect")
            reasons.append(
                ReasonItem(
                    tag="Hidden target",
                    severity="high",
                    msg="The link hides its real destination using an @ sign.",
                )
            )

        if re.search(r"login|verify|secure|update|kyc|reward|claim|account|confirm", host + parsed.path, re.IGNORECASE):
            s += 16
            flags.append("Lure keyword")
            reasons.append(
                ReasonItem(
                    tag="Phishing lure",
                    severity="warn",
                    msg="The link contains words like “login” or “verify” to look official.",
                )
            )

        is_official = bool(OFFICIAL_DOMAINS_RE.search(host))
        if _has_lookalike_brand(host, is_official):
            s += 26
            flags.append("Look-alike brand")
            reasons.append(
                ReasonItem(
                    tag="Impersonation",
                    severity="high",
                    msg="The website name looks like a well-known brand, but it isn’t their official address.",
                )
            )

        if len(host) > 35 or len(candidate) > 110:
            s += 8
            flags.append("Unusually long")
            reasons.append(ReasonItem(tag="Obfuscation", severity="warn", msg="The link is unusually long."))

        if check_phishtank(candidate):
            s += 60
            known_bad_source = "PhishTank"
            flags.append("Known PhishTank URL")
            reasons.append(
                ReasonItem(
                    tag="Known phishing",
                    severity="high",
                    msg="This exact link is listed in PhishTank as an active phishing site.",
                )
            )

        if enable_network_lookups:
            if check_google_safe_browsing(candidate):
                s += 60
                known_bad_source = known_bad_source or "Google Safe Browsing"
                flags.append("Google Safe Browsing threat")
                reasons.append(
                    ReasonItem(
                        tag="Safe Browsing",
                        severity="high",
                        msg="Google Safe Browsing flagged this link as unsafe.",
                    )
                )

            age_days = get_domain_age_days(host)
            if age_days is not None and age_days < 30:
                s += 24
                flags.append(f"New domain ({age_days}d)")
                reasons.append(
                    ReasonItem(
                        tag="New domain",
                        severity="high",
                        msg=f"This domain was registered {age_days} days ago, which is common for disposable scam sites.",
                    )
                )
            elif age_days is not None and age_days < 90:
                s += 14
                flags.append(f"Young domain ({age_days}d)")
                reasons.append(
                    ReasonItem(
                        tag="Young domain",
                        severity="warn",
                        msg=f"This domain is relatively new ({age_days} days old).",
                    )
                )

        inspected.append(
            LinkItem(
                raw=raw,
                host=host,
                protocol=parsed.scheme.upper(),
                official=is_official,
                flags=flags,
                score=min(100, s),
                domain_age_days=age_days,
                known_bad_source=known_bad_source,
            )
        )
        max_score = max(max_score, min(100, s))

    return min(max_score, 100), len(raw_urls), inspected
