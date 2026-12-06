from fastapi.testclient import TestClient

from backend.main import app
from backend.nlp_service import check_text_rules, get_plain_language_reasons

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
    res = client.options(
        "/scan/message",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"


if __name__ == "__main__":
    test_nlp_rule_checks()
    test_health()
    test_scan_routes_return_expected_shape()
    test_blank_text_rejected()
    test_cors_allows_vite_frontend()
    print("All NLP rule, backend API, and CORS tests passed.")
