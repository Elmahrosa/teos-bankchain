from datetime import datetime, timedelta
from typing import Optional
import hmac

from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Header, HTTPException, Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from backend.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
# auto_error=False lets verify_request decide between JWT and server API key.
security = HTTPBearer(auto_error=False)

# Roles that the trusted Next.js proxy is allowed to assert for a session.
PROXY_ROLES = frozenset({
    "user",
    "agent",
    "founder",
    "bank_admin",
    "compliance_officer",
    "operations",
})


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against hash"""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash password"""
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create JWT access token"""
    to_encode = data.copy()

    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def _verify_jwt(token: str) -> dict:
    try:
        return jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
        )
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")


def verify_token(credentials: Optional[HTTPAuthorizationCredentials] = Security(security)) -> dict:
    """Verify a JWT bearer token (kept for callers that require JWT only)."""
    if not credentials or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    return _verify_jwt(credentials.credentials)


async def verify_request(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security),
    x_api_key: Optional[str] = Header(default=None, alias="X-API-Key"),
    x_authenticated_user_id: Optional[str] = Header(default=None, alias="X-Authenticated-User-Id"),
    x_authenticated_role: Optional[str] = Header(default=None, alias="X-Authenticated-Role"),
) -> dict:
    """Authenticate a backend request.

    Two accepted paths:
    1. The caller's own JWT in `Authorization: Bearer <token>`.
    2. The server-side proxy key in `X-API-Key`, plus identity headers that the
       proxy derives from an independently verified session cookie. Clients
       cannot self-assert an identity: the key and the headers must both be
       valid, and the proxy strips any client-supplied identity headers.
    """
    if credentials and credentials.credentials:
        return _verify_jwt(credentials.credentials)

    configured_key = settings.BACKEND_API_KEY
    if (
        configured_key
        and x_api_key
        and hmac.compare_digest(x_api_key, configured_key)
    ):
        user_id = (x_authenticated_user_id or "").strip()
        role = (x_authenticated_role or "").strip()
        if not user_id or role not in PROXY_ROLES:
            raise HTTPException(status_code=401, detail="Invalid proxy identity headers")
        return {"sub": user_id, "role": role}

    raise HTTPException(status_code=401, detail="Invalid authentication credentials")
