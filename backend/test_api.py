import inspect
import os
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.explanation_service import generate_explanation
from backend.main import app
from backend.nlp_service import check_text_rules, get_plain_language_reasons
from backend.risk_engine import BASE_WEIGHTS, combine_risk_scores
from backend.security import rate_limiter
from backend.url_service import (
    SSRFBlockedError,
    assert_safe_outbound_url,
    check_phishtank,
    get_domain_age_days,
    inspect_links,
    is_internal_ip,
)

client = TestClient(app)


def test_nlp_rule_checks():
    samples = [
        ("Act immediately, last chance today only!", "urgency"),
        ("Your account will be blocked with legal action.", "threats"),
        ("Please share the 6-digit OTP and your PIN.", "otp_requests"),
        ("Pay ₹999 registration fee to confirm.", "advance_fees"),
        ("Congratulations! You have won a free iPhone lottery prize!", "prizes"),
        ("Work from home! Earn ₹5000 daily with no experience.", "fake_earnings"),
    ]
    for text, expected_rule in samples:
        res = check_text_rules(text)
        assert expected_rule in res.matched_rules, (expected_rule, res.matched_rules)
        plain = get_plain_language_reasons(text)
        assert len(plain) > 0 and all(isinstance(r, str) and len(r) > 10 for r in plain)

    clean = check_text_rules("Hey, see you at the office tomorrow morning.")
    assert clean.score == 0
    assert clean.matched_rules == []
    assert clean.reasons == []


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"


def test_scan_routes_return_expected_shape():
    cases = [
        (
            "/scan/message",
            "Your bank account will be blocked today. Verify KYC immediately at http://secure-bank-kyc.xyz/login and send OTP.",
            "danger",
        ),
        ("/scan/website", "http://secure-bank-login-verify.top/update", "danger"),
        ("/scan/website", "https://www.onlinesbi.sbi/", "safe"),
        (
            "/scan/email",
            "Subject: Account suspended!\nFrom: support@bank-alerts.example\n\nConfirm your password immediately.",
            "danger",
        ),
        (
            "/scan/offer",
            "Congratulations! Work from home job. Pay ₹999 registration fees. Earn ₹5000 daily.",
            "danger",
        ),
    ]

    for route, text, expected_level in cases:
        res = client.post(route, json={"text": text})
        assert res.status_code == 200, (route, res.text)
        data = res.json()
        assert isinstance(data["score"], int)
        assert 0 <= data["score"] <= 100
        assert data["level"] == expected_level, (route, data)
        assert isinstance(data["reasons"], list) and len(data["reasons"]) > 0
        assert isinstance(data["actions"], list) and len(data["actions"]) > 0


def test_blank_text_rejected():
    res = client.post("/scan/message", json={"text": "   "})
    assert res.status_code == 422


def test_cors_allows_vite_frontend():
    for origin in [
        "http://localhost:5173",
        "https://ai-scam-shield-frontend.vercel.app",
        "https://ai-scam-shield-frontend-a056jsv7p.vercel.app",
    ]:
        res = client.options(
            "/scan/message",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
            },
        )
        assert res.status_code == 200
        assert res.headers.get("access-control-allow-origin") == origin


def test_url_service_checks_and_ssrf_guard():
    # Lexical checks (IP, dashes, strange ending, look-alike brand, shortener, missing HTTPS)
    reasons = []
    score, count, links = inspect_links(
        "http://192.168.1.50/login http://sbi-kyc-update.xyz/verify https://bit.ly/claim http://paypa1-verify.top/auth",
        reasons,
        allow_bare_domain=True,
        enable_network_lookups=False,
    )
    assert count == 4 and len(links) == 4 and score >= 60
    all_flags = {flag for link in links for flag in link.flags}
    assert "Internal / private address" in all_flags
    assert ".xyz TLD" in all_flags
    assert "Many dashes" in all_flags
    assert "Shortened link" in all_flags
    assert "Missing HTTPS" in all_flags
    assert "Look-alike brand" in all_flags

    # SSRF guard blocks loopback, private, link-local metadata, CGNAT, and IPv6 loopback
    for blocked_ip in ["127.0.0.1", "10.0.0.1", "172.16.5.4", "192.168.1.1", "169.254.169.254", "100.64.0.1", "::1"]:
        assert is_internal_ip(blocked_ip), f"Expected blocked IP: {blocked_ip}"

    for unsafe_url in ["http://127.0.0.1/admin", "http://169.254.169.254/latest/meta-data/", "http://localhost:8000", "file:///etc/passwd"]:
        try:
            assert_safe_outbound_url(unsafe_url)
            raise AssertionError(f"SSRF guard failed to block {unsafe_url}")
        except SSRFBlockedError:
            pass

    # PhishTank known phishing URL lookup (local CSV, zero outbound request to target)
    assert check_phishtank("https://appopener.com/web/plfjl4zof") is True
    assert check_phishtank("https://www.onlinesbi.sbi/") is False

    # RDAP/WHOIS domain age parsing with mocked RDAP payload (deterministic offline test)
    get_domain_age_days.cache_clear()

    class _FakeResp:
        status_code = 200

        @staticmethod
        def json():
            return {"events": [{"eventAction": "registration", "eventDate": "1997-09-15T04:00:00Z"}]}

    with patch("backend.url_service.requests.get", return_value=_FakeResp()):
        age_days = get_domain_age_days("google.com")
    assert age_days is not None and age_days > 3650, f"Unexpected google.com age: {age_days}"


def test_risk_engine_weights_and_unavailable_reweighting():
    assert abs(sum(BASE_WEIGHTS.values()) - 1.0) < 1e-9

    # 1. Message with no URL -> url and threat_lists must be "unavailable" and ML+language re-weighted
    no_url = combine_risk_scores(
        "URGENT: Share your 6-digit OTP and PIN immediately to receive ₹15,000 cashback!",
        "message",
        enable_network_lookups=False,
    )
    sig_map = {s.key: s for s in no_url.signals}
    assert sig_map["ml"].status == "available" and sig_map["ml"].score is not None
    assert sig_map["language"].status == "available" and sig_map["language"].score is not None
    assert sig_map["url"].status == "unavailable" and sig_map["url"].score is None
    assert sig_map["threat_lists"].status == "unavailable" and sig_map["threat_lists"].score is None
    assert abs((sig_map["ml"].effective_weight + sig_map["language"].effective_weight) - 1.0) < 1e-3
    assert no_url.level == "danger"

    # 2. Website scan -> ml and language are "unavailable", url + threat_lists re-weighted (62.5% / 37.5%)
    web_phish = combine_risk_scores("https://appopener.com/web/plfjl4zof", "website", enable_network_lookups=False)
    web_sigs = {s.key: s for s in web_phish.signals}
    assert web_sigs["ml"].status == "unavailable"
    assert web_sigs["language"].status == "unavailable"
    assert web_sigs["url"].status == "available" and abs(web_sigs["url"].effective_weight - 0.625) < 1e-3
    assert web_sigs["threat_lists"].status == "available" and web_sigs["threat_lists"].score == 100
    assert web_phish.score >= 85 and web_phish.level == "danger"

    # 3. Message WITH URL -> all 4 checks available
    msg_with_url = combine_risk_scores(
        "Your bank account will be blocked today. Verify KYC immediately at http://secure-bank-kyc.xyz/login and send OTP.",
        "message",
        enable_network_lookups=False,
    )
    assert all(s.status == "available" for s in msg_with_url.signals)
    assert len(msg_with_url.highlights) > 0
    assert msg_with_url.level == "danger"


def test_explanation_service_evidence_only_and_languages():
    # Confirm generate_explanation does not accept raw user text
    sig_params = set(inspect.signature(generate_explanation).parameters.keys())
    assert "text" not in sig_params and "raw_text" not in sig_params

    res = combine_risk_scores(
        "Your bank account will be blocked today. Share OTP immediately.",
        "message",
        language="en",
        enable_network_lookups=False,
        use_gemini=False,
    )
    assert res.explanation is not None
    assert res.explanation.language == "en"
    assert res.explanation.source == "fallback"
    assert str(res.score) in res.explanation.summary

    for lang in ("hi", "mr"):
        localized = generate_explanation(
            scan_type="message",
            score=res.score,
            level=res.level,
            reasons=res.reasons,
            language=lang,
            use_gemini=False,
        )
        assert localized.language == lang
        assert len(localized.summary) > 10
        assert len(localized.next_steps) >= 3


def test_security_protections_uploads_and_wording():
    rate_limiter.reset()

    # 1. Security headers + HTTPS enforcement on non-local host
    res_http_get = client.get("/health", headers={"Host": "scamshield.example.com", "X-Forwarded-Proto": "http"}, follow_redirects=False)
    assert res_http_get.status_code == 308
    assert res_http_get.headers["location"].startswith("https://")

    res_http_post = client.post(
        "/scan/message",
        json={"text": "hello"},
        headers={"Host": "scamshield.example.com", "X-Forwarded-Proto": "http"},
    )
    assert res_http_post.status_code == 426

    res_https = client.get("/health", headers={"Host": "scamshield.example.com", "X-Forwarded-Proto": "https"})
    assert res_https.status_code == 200
    assert "max-age=31536000" in res_https.headers.get("strict-transport-security", "")
    assert res_https.headers.get("x-content-type-options") == "nosniff"
    assert res_https.headers.get("x-frame-options") == "DENY"

    # 2. Input length limits
    assert client.post("/scan/message", json={"text": "a" * 10001}).status_code == 422
    assert client.post("/scan/website", json={"text": "https://example.com/" + ("a" * 2050)}).status_code == 422

    # 3. Validated uploads
    ok_upload = client.post(
        "/scan/upload",
        files={"file": ("suspicious.txt", b"URGENT: Share OTP at http://sbi-kyc.xyz/login", "text/plain")},
    )
    assert ok_upload.status_code == 200
    assert ok_upload.json()["level"] == "danger"

    assert client.post("/scan/upload", files={"file": ("bad.exe", b"MZ\x90\x00", "application/octet-stream")}).status_code == 415
    assert client.post("/scan/upload", files={"file": ("spoof.txt", b"MZ\x90\x00binary", "text/plain")}).status_code == 415
    assert client.post("/scan/upload", files={"file": ("null.txt", b"hello\x00world", "text/plain")}).status_code == 400
    assert client.post("/scan/upload", files={"file": ("empty.txt", b"", "text/plain")}).status_code == 400
    assert client.post("/scan/upload", files={"file": ("huge.txt", b"a" * (262144 + 10), "text/plain")}).status_code == 413

    # 4. Rate limiting (429 after limit)
    rate_limiter.reset()
    prev_limit = os.environ.get("RATE_LIMIT_REQUESTS")
    os.environ["RATE_LIMIT_REQUESTS"] = "3"
    try:
        for _ in range(3):
            r = client.post("/scan/offer", json={"text": "Interview invite at 11 AM."})
            assert r.status_code == 200
        blocked = client.post("/scan/offer", json={"text": "Interview invite at 11 AM."})
        assert blocked.status_code == 429
        assert "retry-after" in blocked.headers
    finally:
        if prev_limit is None:
            os.environ.pop("RATE_LIMIT_REQUESTS", None)
        else:
            os.environ["RATE_LIMIT_REQUESTS"] = prev_limit
        rate_limiter.reset()

    # 5. Wording check: "potentially suspicious", never "guaranteed safe"
    caution = combine_risk_scores(
        "Update your KYC details soon.",
        "message",
        enable_network_lookups=False,
        use_gemini=False,
    )
    assert "potentially suspicious" in caution.title.lower() or "potentially suspicious" in caution.subtitle.lower()
    safe_res = combine_risk_scores("See you at 5 PM.", "message", enable_network_lookups=False, use_gemini=False)
    for text_field in [caution.title, caution.subtitle, caution.explanation.summary, safe_res.title, safe_res.subtitle, safe_res.explanation.summary]:
        assert "guaranteed safe" not in text_field.lower()


def test_voice_screenshot_and_extension_endpoints():
    rate_limiter.reset()

    # 1. Voice-call scam detection
    voice_scam = client.post(
        "/scan/voice",
        json={
            "text": "This is CBI narcotics officer. Your Aadhaar was misused and you are under digital arrest. Install AnyDesk and do not disconnect."
        },
    )
    assert voice_scam.status_code == 200
    vdata = voice_scam.json()
    assert vdata["level"] == "danger" and vdata["score"] >= 60
    assert vdata["category"] == "Voice Call Scam"

    voice_safe = client.post(
        "/scan/voice",
        json={"text": "Hello, this is Priya from City Clinic confirming your dental appointment tomorrow at 4 PM."},
    )
    assert voice_safe.status_code == 200
    assert voice_safe.json()["level"] == "safe"

    # 2. Screenshot upload validation & OCR integration (mocking Gemini response)
    assert (
        client.post("/scan/screenshot", files={"file": ("bad.svg", b"<svg></svg>", "image/svg+xml")}).status_code
        == 415
    )
    assert (
        client.post("/scan/screenshot", files={"file": ("bad.png", b"NOT_A_PNG", "image/png")}).status_code == 415
    )
    assert client.post("/scan/screenshot", files={"file": ("empty.png", b"", "image/png")}).status_code == 400

    png_1x1 = bytes.fromhex(
        "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082"
    )

    class _FakeOCRResp:
        text = "URGENT: Your SBI KYC is blocked. Pay ₹999 at http://sbi-kyc.xyz/login and share OTP."

    class _FakeModels:
        @staticmethod
        def generate_content(**kwargs):
            return _FakeOCRResp()

    class _FakeClient:
        models = _FakeModels()

    with patch("backend.media_service._get_gemini_client", return_value=_FakeClient()):
        ocr_res = client.post("/scan/screenshot", files={"file": ("screen.png", png_1x1, "image/png")})
    assert ocr_res.status_code == 200
    assert ocr_res.json()["level"] == "danger"
    assert "sbi-kyc.xyz" in (ocr_res.json()["extracted_text"] or "")

    # 3. Voice audio upload validation & transcription integration
    assert (
        client.post("/scan/voice-audio", files={"file": ("note.txt", b"hello", "text/plain")}).status_code == 415
    )
    assert (
        client.post("/scan/voice-audio", files={"file": ("fake.wav", b"NOT_A_WAVE", "audio/wav")}).status_code == 415
    )

    minimal_wav = b"RIFF\x24\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00\x40\x1f\x00\x00\x80\x3e\x00\x00\x02\x00\x10\x00data\x00\x00\x00\x00"

    class _FakeAudioResp:
        text = "This is cyber police. You are under digital arrest, install AnyDesk now."

    class _FakeAudioModels:
        @staticmethod
        def generate_content(**kwargs):
            return _FakeAudioResp()

    class _FakeAudioClient:
        models = _FakeAudioModels()

    with patch("backend.media_service._get_gemini_client", return_value=_FakeAudioClient()):
        aud_res = client.post("/scan/voice-audio", files={"file": ("call.wav", minimal_wav, "audio/wav")})
    assert aud_res.status_code == 200
    assert aud_res.json()["level"] == "danger"
    assert aud_res.json()["category"] == "Voice Call Scam"


if __name__ == "__main__":
    rate_limiter.reset()
    test_nlp_rule_checks()
    test_url_service_checks_and_ssrf_guard()
    test_risk_engine_weights_and_unavailable_reweighting()
    test_explanation_service_evidence_only_and_languages()
    test_security_protections_uploads_and_wording()
    test_voice_screenshot_and_extension_endpoints()
    test_health()
    test_scan_routes_return_expected_shape()
    test_blank_text_rejected()
    test_cors_allows_vite_frontend()
    print("All voice, screenshot, security, upload, NLP rule, URL/SSRF, risk engine, explanation, backend API, and CORS tests passed.")
