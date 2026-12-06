"""Evidence-only Gemini explanation generator in English, Hindi, and Marathi.

Security & grounding rule:
Only structured findings (score, level, category, reasons) are sent to Gemini—never raw user text or URLs.
Gemini must not invent a score or claim anything beyond the supplied evidence.
"""

import json
import os
import re
from functools import lru_cache
from typing import Literal

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from backend.schemas import ExplanationData, ReasonItem

LanguageCode = Literal["en", "hi", "mr"]

LANGUAGE_NAMES: dict[LanguageCode, str] = {
    "en": "English",
    "hi": "Hindi (Devanagari script)",
    "mr": "Marathi (Devanagari script)",
}

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"


class _GeminiExplanationSchema(BaseModel):
    summary: str = Field(..., description="2 to 3 simple sentences strictly grounded in the provided findings.")
    next_steps: list[str] = Field(..., min_length=2, max_length=5, description="Short, actionable next steps.")


@lru_cache(maxsize=1)
def _get_gemini_client() -> genai.Client | None:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None
    try:
        return genai.Client(api_key=api_key)
    except Exception:
        return None


def _fallback_explanation(
    score: int,
    level: Literal["safe", "warning", "danger"],
    reasons: list[ReasonItem],
    language: LanguageCode,
) -> ExplanationData:
    reason_msgs = [r.msg for r in reasons[:2]]
    joined = " ".join(reason_msgs) if reason_msgs else ""

    if language == "hi":
        if level == "danger":
            summary = (
                f"इस जांच में जोखिम स्कोर {score}/100 आया है और यह संभावित रूप से संदिग्ध व उच्च जोखिम वाला है। "
                "पाए गए संकेतों के अनुसार इसमें धोखाधड़ी के लक्षण हैं, इसलिए कोई भी कार्रवाई न करें।"
            )
            steps = [
                "किसी भी लिंक पर क्लिक न करें और न ही कोई अटैचमेंट खोलें।",
                "अपना OTP, PIN या पासवर्ड किसी के साथ साझा न करें।",
                "किसी नौकरी, इनाम या खाते के लिए कोई शुल्क न दें।",
                "आधिकारिक वेबसाइट के नंबर से कंपनी से पुष्टि करें या 1930 / cybercrime.gov.in पर रिपोर्ट करें।",
            ]
        elif level == "warning":
            summary = (
                f"इस जांच में जोखिम स्कोर {score}/100 आया है और यह सामग्री संभावित रूप से संदिग्ध है। "
                "कोई भी कदम उठाने से पहले आधिकारिक स्रोत से जांच जरूर करें।"
            )
            steps = [
                "लिंक खोलने या जवाब देने से पहले रुककर जांच करें।",
                "OTP, PIN या बैंक विवरण कभी साझा न करें।",
                "कंपनी की आधिकारिक वेबसाइट या ऐप से सीधे संपर्क करें।",
            ]
        else:
            summary = (
                f"इस जांच में जोखिम स्कोर {score}/100 रहा और कोई बड़ा संदिग्ध संकेत नहीं मिला। "
                "यह सुरक्षित होने की गारंटी नहीं है—सावधानी रखें क्योंकि कोई भी टूल हर धोखाधड़ी नहीं पकड़ सकता।"
            )
            steps = [
                "केवल उन्हीं लोगों के लिंक खोलें जिन पर आपको पूरा भरोसा हो।",
                "अपना OTP, PIN या पासवर्ड कभी किसी को न बताएं।",
                "संदेह होने पर कंपनी की आधिकारिक वेबसाइट से नंबर लेकर कॉल करें।",
            ]
        return ExplanationData(summary=summary, next_steps=steps, language="hi", source="fallback")

    if language == "mr":
        if level == "danger":
            summary = (
                f"या तपासणीत जोखीम स्कोअर {score}/100 आला असून ही बाब संभाव्यतः संशयास्पद व धोकादायक आहे. "
                "सापडलेल्या लक्षणांनुसार यात फसवणुकीची चिन्हे आहेत, त्यामुळे कोणतीही कृती करू नका."
            )
            steps = [
                "कोणत्याही लिंकवर क्लिक करू नका किंवा फाईल उघडू नका.",
                "तुमचा OTP, PIN किंवा पासवर्ड कोणाशीही शेअर करू नका.",
                "नोकरी, बक्षीस किंवा खात्यासाठी कोणतेही पैसे भरू नका.",
                "अधिकृत वेबसाईटवरील नंबरवर संपर्क साधा किंवा 1930 / cybercrime.gov.in वर तक्रार नोंदवा.",
            ]
        elif level == "warning":
            summary = (
                f"या तपासणीत जोखीम स्कोअर {score}/100 आला असून ही बाब संभाव्यतः संशयास्पद वाटते. "
                "पुढील पाऊल उचलण्यापूर्वी अधिकृत कंपनीकडून खात्री करून घ्या."
            )
            steps = [
                "लिंक उघडण्यापूर्वी किंवा उत्तर देण्यापूर्वी खात्री करा.",
                "OTP, PIN किंवा पासवर्ड कधीही कोणाला देऊ नका.",
                "कंपनीच्या अधिकृत वेबसाईट किंवा अ‍ॅपवरून थेट तपासणी करा.",
            ]
        else:
            summary = (
                f"या तपासणीत जोखीम स्कोअर {score}/100 असून मोठा संशयास्पद संकेत आढळला नाही. "
                "मात्र ही सुरक्षिततेची हमी नाही—काळजी घ्या कारण कोणतेही साधन सर्व फसवणूक ओळखू शकत नाही."
            )
            steps = [
                "फक्त ओळखीच्या आणि विश्वासू लोकांकडून आलेल्याच लिंक्स उघडा.",
                "OTP, PIN किंवा पासवर्ड कधीही शेअर करू नका.",
                "शंका असल्यास अधिकृत वेबसाईटवरील क्रमांकावर संपर्क साधा.",
            ]
        return ExplanationData(summary=summary, next_steps=steps, language="mr", source="fallback")

    # English fallback
    if level == "danger":
        summary = (
            f"This check scored {score}/100 and is potentially suspicious with strong scam indicators. "
            f"{joined or 'Multiple scam indicators were triggered.'} Avoid replying, clicking links, or sending money."
        )
        steps = [
            "Don’t click the link or open any attachment.",
            "Never share your OTP, PIN or password.",
            "Don’t pay anything to “unlock” a job, prize or account.",
            "Contact the company using the number on its official website or card.",
            "Block the sender and report it at cybercrime.gov.in or call 1930.",
        ]
    elif level == "warning":
        summary = (
            f"This check scored {score}/100 and looks potentially suspicious because some warning signs were found. "
            f"{joined or 'Review the flagged signals carefully.'} Verify independently with the official organization before acting."
        )
        steps = [
            "Pause before clicking any link or replying.",
            "Never share your OTP, PIN or password.",
            "Contact the company directly using its official website or app.",
            "If suspicious, report it at cybercrime.gov.in or call 1930.",
        ]
    else:
        summary = (
            f"This check scored {score}/100 with no major warning signs found, though automated checks cannot promise safety. "
            "If anything still feels potentially suspicious, verify independently with the real organization."
        )
        steps = [
            "Still, only click links from people you know and trust.",
            "Never share an OTP, PIN or password.",
            "When unsure, call the company using the number on its official website.",
        ]
    return ExplanationData(summary=summary, next_steps=steps, language="en", source="fallback")


def generate_explanation(
    scan_type: str,
    score: int,
    level: Literal["safe", "warning", "danger"],
    reasons: list[ReasonItem],
    language: LanguageCode = "en",
    use_gemini: bool | None = None,
) -> ExplanationData:
    """Generate a 2-3 sentence explanation and next steps using ONLY the findings (never raw input text)."""
    if use_gemini is None:
        use_gemini = os.getenv("ENABLE_GEMINI_EXPLANATION", "true").lower() != "false"

    if not use_gemini:
        return _fallback_explanation(score, level, reasons, language)

    client = _get_gemini_client()
    if client is None:
        return _fallback_explanation(score, level, reasons, language)

    findings_payload = {
        "scan_type": scan_type,
        "risk_score_out_of_100": score,
        "risk_level": level,
        "findings": [{"tag": r.tag, "severity": r.severity, "reason": r.msg} for r in reasons],
    }

    target_lang = LANGUAGE_NAMES[language]
    system_instruction = (
        "You are a calm, clear digital safety assistant explaining automated security findings to everyday users. "
        f"Write your entire output (both summary and next_steps) in {target_lang}. "
        "Strict rules:\n"
        "1. Write 'summary' in 2 to 3 short, simple sentences.\n"
        "2. Write 'next_steps' as 3 to 5 clear, practical bullet points.\n"
        "3. Use ONLY the provided findings JSON (risk_score_out_of_100, risk_level, and findings). "
        "Do NOT invent, change, or estimate a different score. "
        "Do NOT claim any brand names, URLs, sender addresses, or facts not present in the findings JSON.\n"
        "4. NEVER say 'guaranteed safe' or imply safety is guaranteed. Describe risky or uncertain items as 'potentially suspicious'.\n"
        "5. When risk_level is 'warning' or 'danger', include reporting via cybercrime.gov.in or helpline 1930 in next_steps."
    )

    model_name = os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip() or DEFAULT_GEMINI_MODEL

    try:
        response = client.models.generate_content(
            model=model_name,
            contents=json.dumps(findings_payload, ensure_ascii=False),
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.2,
                response_mime_type="application/json",
                response_schema=_GeminiExplanationSchema,
            ),
        )
        parsed = json.loads(response.text)
        summary = str(parsed.get("summary") or "").strip()
        summary = re.sub(r"\bguaranteed\s+safe\b", "verified safe (no tool can promise safety)", summary, flags=re.IGNORECASE)
        next_steps = [
            re.sub(r"\bguaranteed\s+safe\b", "verified safe (no tool can promise safety)", str(step).strip(), flags=re.IGNORECASE)
            for step in (parsed.get("next_steps") or [])
            if str(step).strip()
        ]
        if summary and next_steps:
            return ExplanationData(
                summary=summary,
                next_steps=next_steps[:5],
                language=language,
                source="gemini",
            )
    except Exception:
        pass

    return _fallback_explanation(score, level, reasons, language)
