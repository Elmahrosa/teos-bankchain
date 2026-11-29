import os

# Test-only placeholders. No real database or secret is used or printed.
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://placeholder:placeholder@localhost/placeholder")
os.environ.setdefault("SECRET_KEY", "test-only-backend-secret-placeholder")
os.environ.setdefault("BACKEND_API_KEY", "test-only-backend-api-key-placeholder")
