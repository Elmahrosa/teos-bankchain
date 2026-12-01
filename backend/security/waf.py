from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
import re
from typing import List, Pattern

MAX_BODY_BYTES = 1024 * 1024


class WAFMiddleware(BaseHTTPMiddleware):
    """Web Application Firewall middleware for common attacks"""

    def __init__(self, app):
        super().__init__(app)

        # Targeted SQL injection signatures. Avoid generic words such as
        # "or" or "=" so ordinary prose and query values keep working.
        self.sql_patterns: List[Pattern] = [
            re.compile(r"(\bunion\b[\s\S]*\bselect\b)", re.IGNORECASE),
            re.compile(r"(;\s*drop\s+table\b)", re.IGNORECASE),
            re.compile(r"(;\s*delete\s+from\b)", re.IGNORECASE),
            re.compile(r"('\s*or\s*'?1'?\s*=\s*'?1'?)", re.IGNORECASE),
            re.compile(r"(\bpg_sleep\s*\()", re.IGNORECASE),
            re.compile(r"(\binformation_schema\b)", re.IGNORECASE),
        ]

        # Targeted XSS signatures. Generic "on*=" matching rejected normal
        # text, so only named event handlers are blocked.
        self.xss_patterns: List[Pattern] = [
            re.compile(r"<script[^>]*>[\s\S]*?</script>", re.IGNORECASE),
            re.compile(r"javascript:", re.IGNORECASE),
            re.compile(r"<(?:iframe|object|embed)\b", re.IGNORECASE),
            re.compile(
                r"\b(?:onerror|onload|onclick|onmouseover|onfocus|onanimationstart)\s*=",
                re.IGNORECASE,
            ),
        ]

        # Path traversal patterns
        self.path_traversal_patterns: List[Pattern] = [
            re.compile(r"\.\./"),
            re.compile(r"\.\.\\"),
        ]

        # Blocked user agents (bots, scanners)
        self.blocked_user_agents: List[Pattern] = [
            re.compile(r"sqlmap", re.IGNORECASE),
            re.compile(r"nikto", re.IGNORECASE),
            re.compile(r"nmap", re.IGNORECASE),
            re.compile(r"masscan", re.IGNORECASE),
        ]

    async def dispatch(self, request: Request, call_next):
        # Check user agent
        user_agent = request.headers.get("user-agent", "")
        if self._is_blocked_user_agent(user_agent):
            return JSONResponse(status_code=403, content={"detail": "Forbidden"})

        # Check for SQL injection in query parameters
        for param, value in request.query_params.items():
            if self._contains_sql_injection(str(value)):
                return JSONResponse(status_code=400, content={"detail": "Invalid request"})

        # Check for XSS in query parameters
        for param, value in request.query_params.items():
            if self._contains_xss(str(value)):
                return JSONResponse(status_code=400, content={"detail": "Invalid request"})

        # Check for path traversal
        if self._contains_path_traversal(request.url.path):
            return JSONResponse(status_code=400, content={"detail": "Invalid request"})

        # Enforce a body size limit before handing the request downstream.
        # Request.body() caches the payload so call_next can still read it.
        if request.method in ["POST", "PUT", "PATCH"]:
            declared_length = request.headers.get("content-length", "")
            if declared_length.isdigit() and int(declared_length) > MAX_BODY_BYTES:
                return JSONResponse(status_code=413, content={"detail": "Request body too large"})
            try:
                body = await request.body()
            except Exception:
                return JSONResponse(status_code=400, content={"detail": "Invalid request"})
            if len(body) > MAX_BODY_BYTES:
                return JSONResponse(status_code=413, content={"detail": "Request body too large"})

        response = await call_next(request)

        # Security headers. CSP belongs to the HTML frontend, not backend JSON.
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

        return response

    def _is_blocked_user_agent(self, user_agent: str) -> bool:
        """Check if user agent is blocked"""
        return any(pattern.search(user_agent) for pattern in self.blocked_user_agents)

    def _contains_sql_injection(self, text: str) -> bool:
        """Check for SQL injection patterns"""
        return any(pattern.search(text) for pattern in self.sql_patterns)

    def _contains_xss(self, text: str) -> bool:
        """Check for XSS patterns"""
        return any(pattern.search(text) for pattern in self.xss_patterns)

    def _contains_path_traversal(self, path: str) -> bool:
        """Check for path traversal patterns"""
        return any(pattern.search(path) for pattern in self.path_traversal_patterns)
