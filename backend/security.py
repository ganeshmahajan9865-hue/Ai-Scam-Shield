"""Security middleware: HTTPS enforcement, security headers, body size caps, and sliding-window rate limiting."""

import os
import threading
import time
from collections import defaultdict, deque
from urllib.parse import urlparse

from fastapi import Request
from fastapi.responses import JSONResponse, RedirectResponse
from starlette.middleware.base import BaseHTTPMiddleware

LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1", "testclient", "testserver"}
RATE_LIMITED_PATHS = {
    "/scan/message",
    "/scan/website",
    "/scan/email",
    "/scan/offer",
    "/scan/voice",
    "/scan/upload",
    "/scan/screenshot",
    "/scan/voice-audio",
}

MAX_JSON_BODY_BYTES = 65_536  # 64 KB
MAX_UPLOAD_BODY_BYTES = 327_680  # 320 KB (allows 256 KB text file + multipart framing)
MAX_MEDIA_BODY_BYTES = 5_500_000  # 5.5 MB (allows up to 5 MB audio / 4 MB screenshot)


class SlidingWindowRateLimiter:
    """Thread-safe per-IP sliding window rate limiter."""

    def __init__(self, max_requests: int = 30, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str) -> tuple[bool, int, int]:
        limit = int(os.getenv("RATE_LIMIT_REQUESTS", str(self.max_requests)))
        window = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", str(self.window_seconds)))
        now = time.monotonic()
        cutoff = now - window

        with self._lock:
            q = self._buckets[key]
            while q and q[0] <= cutoff:
                q.popleft()

            if len(q) >= limit:
                retry_after = max(1, int(window - (now - q[0])))
                return False, 0, retry_after

            q.append(now)
            remaining = max(0, limit - len(q))
            return True, remaining, 0

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()


def is_https_request(request: Request) -> bool:
    forwarded_proto = (request.headers.get("x-forwarded-proto") or "").split(",")[0].strip().lower()
    if forwarded_proto:
        return forwarded_proto == "https"
    return request.url.scheme.lower() == "https"


def _request_host(request: Request) -> str:
    host_header = request.headers.get("host") or request.url.hostname or ""
    if host_header.startswith("["):
        return host_header.split("]", 1)[0].lstrip("[").lower()
    return host_header.split(":", 1)[0].lower()


def _attach_security_headers(response) -> None:
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"


class SecurityMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        enforce_https = os.getenv("ENFORCE_HTTPS", "true").lower() != "false"
        host = _request_host(request)

        # 1. Enforce HTTPS on non-local hosts
        if enforce_https and host not in LOCAL_HOSTS and not is_https_request(request):
            if request.method == "GET":
                https_url = str(request.url.replace(scheme="https"))
                resp = RedirectResponse(url=https_url, status_code=308)
                _attach_security_headers(resp)
                return resp
            resp = JSONResponse(
                status_code=426,
                content={"detail": "HTTPS is required for API requests."},
            )
            _attach_security_headers(resp)
            return resp

        norm_path = request.url.path[4:] if request.url.path.startswith("/api/") else request.url.path

        # 2. Enforce request payload size limits
        if request.method in {"POST", "PUT", "PATCH"}:
            if norm_path in {"/scan/screenshot", "/scan/voice-audio"}:
                max_bytes = MAX_MEDIA_BODY_BYTES
            elif norm_path == "/scan/upload":
                max_bytes = MAX_UPLOAD_BODY_BYTES
            else:
                max_bytes = MAX_JSON_BODY_BYTES
            content_length = request.headers.get("content-length")
            if content_length:
                try:
                    if int(content_length) > max_bytes:
                        resp = JSONResponse(
                            status_code=413,
                            content={"detail": f"Request payload exceeds {max_bytes} byte limit."},
                        )
                        _attach_security_headers(resp)
                        return resp
                except ValueError:
                    pass

        # 3. Rate limit scan endpoints
        rate_enabled = os.getenv("RATE_LIMIT_ENABLED", "true").lower() != "false"
        rate_headers: dict[str, str] = {}
        if rate_enabled and request.method == "POST" and norm_path in RATE_LIMITED_PATHS:
            client_ip = (
                (request.headers.get("x-forwarded-for") or "").split(",")[0].strip()
                or (request.client.host if request.client else "unknown")
            )
            allowed, remaining, retry_after = rate_limiter.check(f"{client_ip}:{norm_path}")
            limit_val = os.getenv("RATE_LIMIT_REQUESTS", str(rate_limiter.max_requests))
            rate_headers = {
                "X-RateLimit-Limit": str(limit_val),
                "X-RateLimit-Remaining": str(remaining),
            }
            if not allowed:
                resp = JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded. Please wait before scanning again."},
                    headers={**rate_headers, "Retry-After": str(retry_after)},
                )
                _attach_security_headers(resp)
                return resp

        response = await call_next(request)
        for k, v in rate_headers.items():
            response.headers[k] = v
        _attach_security_headers(response)
        return response
