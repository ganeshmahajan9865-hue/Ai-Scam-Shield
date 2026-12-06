"""Rule-based NLP scam pattern checks with plain-language explanations."""

import re
from dataclasses import dataclass
from typing import Literal

from backend.schemas import ReasonItem


@dataclass(frozen=True)
class TextRule:
    id: str
    pattern: re.Pattern[str]
    weight: int
    tag: str
    severity: Literal["high", "warn", "safe"]
    reason: str


@dataclass(frozen=True)
class TextHighlight:
    rule_id: str
    start: int
    end: int
    text: str
    severity: Literal["high", "warn", "safe"]


@dataclass
class RuleCheckResult:
    score: int
    reasons: list[ReasonItem]
    matched_rules: list[str]
    highlights: list[TextHighlight]


TEXT_RULES: tuple[TextRule, ...] = (
    TextRule(
        id="urgency",
        pattern=re.compile(
            r"\b(urgent|immediately|right now|within \d+ ?(min|mins|minute|minutes|hour|hours)|today only|last chance|expires)\b|लगेच|तुरंत|अभी",
            re.IGNORECASE,
        ),
        weight=25,
        tag="Urgency",
        severity="high",
        reason="It tries to rush you. Scammers do this so you don’t stop and think.",
    ),
    TextRule(
        id="threats",
        pattern=re.compile(
            r"\b(blocked|suspended|deactivated|freeze|frozen|legal action|arrest|police case)\b|बंद होणार|बंद हो",
            re.IGNORECASE,
        ),
        weight=22,
        tag="Threat",
        severity="high",
        reason="It threatens you, for example saying your account will be closed or legal action will be taken.",
    ),
    TextRule(
        id="otp_requests",
        pattern=re.compile(
            r"\b(otp|pin|cvv|password|card number|passcode)\b|आधार|पासवर्ड",
            re.IGNORECASE,
        ),
        weight=30,
        tag="Credential",
        severity="high",
        reason="It asks for private details like an OTP, PIN or password. Real companies never do this.",
    ),
    TextRule(
        id="kyc_impersonation",
        pattern=re.compile(
            r"\b(kyc|verify your|update your (account|details)|confirm your (account|identity))\b|बँक|बैंक|खाते|खाता",
            re.IGNORECASE,
        ),
        weight=18,
        tag="Impersonation",
        severity="warn",
        reason="It asks you to “verify” or update account details, a very common trick.",
    ),
    TextRule(
        id="advance_fees",
        pattern=re.compile(
            r"\b(registration fees?|processing fees?|clearance fees?|security fees?|pay (only )?(rs\.?|₹|inr)?\s?\d+|deposit(?:ing)?\s+(?:rs\.?|₹|inr)?\s?\d+|prepaid\s+(?:merchant\s+)?(?:orders?|tasks?)|refundable|advance)\b|pay ₹|pay rs",
            re.IGNORECASE,
        ),
        weight=38,
        tag="Fee trap",
        severity="high",
        reason="It asks you to pay money first. Real jobs and prizes don’t.",
    ),
    TextRule(
        id="prizes",
        pattern=re.compile(
            r"\b(you (have )?won|winner|lottery|lucky draw|prize|free (iphone|gift|money)|cashback)\b|₹\s?\d[\d,]*\s?(lakh|free)",
            re.IGNORECASE,
        ),
        weight=26,
        tag="Bait",
        severity="high",
        reason="It promises a prize or free money you never asked for.",
    ),
    TextRule(
        id="fake_earnings",
        pattern=re.compile(
            r"\b(work from home|part[- ]time\s+(?:task\s+)?job|earn\s+\d+%\s+(?:guaranteed\s+)?commission|earn ₹?\s?\d+.*(daily|per day|weekly)|no experience|guaranteed (return|profit)|double your money|risk[- ]free|crypto|trading tips)\b",
            re.IGNORECASE,
        ),
        weight=28,
        tag="Fake offer",
        severity="warn",
        reason="It promises easy, unrealistic earnings.",
    ),
    TextRule(
        id="payment_trap",
        pattern=re.compile(
            r"\b(gift card|western union|send money to|transfer to this|upi (id|pin)|scan (this )?qr|i am (calling )?from (the )?(bank|police|customs))\b",
            re.IGNORECASE,
        ),
        weight=24,
        tag="Payment trap",
        severity="high",
        reason="It asks for an unusual payment or pretends to be an official.",
    ),
    TextRule(
        id="generic_lure",
        pattern=re.compile(
            r"\b(dear (customer|user|sir|madam)|click here|tap here|download (the )?(apk|app))\b",
            re.IGNORECASE,
        ),
        weight=10,
        tag="Generic lure",
        severity="warn",
        reason="The wording is vague and pushes you to click or install something.",
    ),
    TextRule(
        id="voice_impersonation",
        pattern=re.compile(
            r"\b(digital arrest|cbi|narcotics|enforcement directorate|cyber police|customs officer|trai officer|arrest warrant|money laundering|parcel seized|aadhaar misused|police verification)\b",
            re.IGNORECASE,
        ),
        weight=32,
        tag="Fake official",
        severity="high",
        reason="It pretends to be police, CBI, customs, or TRAI—classic signs of a voice-call “digital arrest” scam.",
    ),
    TextRule(
        id="remote_access",
        pattern=re.compile(
            r"\b(anydesk|teamviewer|quicksupport|rustdesk|share your screen|screen ?share|remote access)\b",
            re.IGNORECASE,
        ),
        weight=34,
        tag="Remote access",
        severity="high",
        reason="It asks you to install a screen-sharing or remote-control app, which lets scammers take over your phone or bank app.",
    ),
    TextRule(
        id="call_coercion",
        pattern=re.compile(
            r"\b(do not disconnect|don't cut the call|stay on the (call|line)|do not tell anyone|transfer to (a )?safe account|video call verification)\b",
            re.IGNORECASE,
        ),
        weight=28,
        tag="Call coercion",
        severity="high",
        reason="It pressures you to stay on the line or move money to a “safe account”—a tactic real officials never use.",
    ),
)


SAFE_CREDENTIAL_WARNING_RE = re.compile(
    r"(never|do not|don't|dont)\s+(share|disclose|give|reveal|ask(?:\s+you)?\s+for)\b",
    re.IGNORECASE,
)


def check_text_rules(text: str) -> RuleCheckResult:
    """Evaluate text against scam rules and return score, plain-language reasons, and matched spans."""
    score = 0
    reasons: list[ReasonItem] = []
    matched_rules: list[str] = []
    highlights: list[TextHighlight] = []

    for rule in TEXT_RULES:
        matches = list(rule.pattern.finditer(text))
        if rule.id == "otp_requests" and matches:
            matches = [
                m
                for m in matches
                if not SAFE_CREDENTIAL_WARNING_RE.search(text[max(0, m.start() - 40) : m.start()])
            ]
        if not matches:
            continue

        score += rule.weight
        matched_rules.append(rule.id)
        reasons.append(ReasonItem(tag=rule.tag, severity=rule.severity, msg=rule.reason))

        for match in matches:
            highlights.append(
                TextHighlight(
                    rule_id=rule.id,
                    start=match.start(),
                    end=match.end(),
                    text=match.group(0),
                    severity=rule.severity,
                )
            )

    return RuleCheckResult(
        score=min(100, score),
        reasons=reasons,
        matched_rules=matched_rules,
        highlights=highlights,
    )


def get_plain_language_reasons(text: str) -> list[str]:
    """Return deduplicated plain-language reasons explaining why the text looks risky."""
    return [r.msg for r in check_text_rules(text).reasons]
