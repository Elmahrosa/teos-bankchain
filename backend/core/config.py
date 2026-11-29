from typing import List

from pydantic import Field, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings, loaded from the environment (or a local .env file)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Environment: fail safe to production behaviour if the variable is absent.
    DEBUG: bool = False
    ENVIRONMENT: str = "production"

    # Database and signing key are required: no fallback values are provided.
    DATABASE_URL: str = Field(..., min_length=1)
    SECRET_KEY: str = Field(..., min_length=1)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # API Keys
    PI_API_KEY: str = ""
    FX_API_KEY: str = ""
    # Server-to-server key used by the Next.js backend proxy. Empty disables
    # this authentication path; user JWTs remain accepted independently.
    BACKEND_API_KEY: str = ""

    # CORS: no permissive local default; deployments must list explicit origins.
    ALLOWED_ORIGINS: List[str] = Field(default_factory=list)

    # Compliance / observability integrations (empty means disabled or default URL)
    OFAC_API_URL: str = ""
    EU_SANCTIONS_URL: str = ""
    SENTRY_DSN: str = ""

    # Firebase
    FIREBASE_PROJECT_ID: str = ""
    FIREBASE_CREDENTIALS_PATH: str = "./firebase-credentials.json"


try:
    settings = Settings()
except ValidationError as exc:
    # Report field names only; never echo environment values in an error message.
    fields = sorted({str(error["loc"][0]) for error in exc.errors()})
    raise RuntimeError(
        "Backend configuration is incomplete: "
        + ", ".join(fields)
        + " must be set in the environment before startup."
    ) from None
