import json
import logging
from decimal import Decimal
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.ext.asyncio import AsyncSession

from backend.core.database import get_db
from backend.core.security import verify_request
from backend.payments.pi_service import PiNetworkService
from backend.payments.fx_service import FXService

router = APIRouter()
pi_service = PiNetworkService()
fx_service = FXService()
logger = logging.getLogger(__name__)

MAX_PAYMENT_AMOUNT = Decimal("1000000")
MAX_METADATA_BYTES = 4096
CURRENCY_PATTERN = r"^[A-Za-z]{3,10}$"


class PaymentCreate(BaseModel):
    amount: Decimal = Field(..., gt=0, le=MAX_PAYMENT_AMOUNT)
    currency: str = Field(..., min_length=3, max_length=10, pattern=CURRENCY_PATTERN)
    memo: str = Field(..., min_length=1, max_length=200)
    metadata: Dict[str, Any]

    @field_validator("metadata")
    @classmethod
    def metadata_must_be_small(cls, value: Dict[str, Any]) -> Dict[str, Any]:
        try:
            encoded = json.dumps(value, separators=(",", ":"), default=str).encode("utf-8")
        except (TypeError, ValueError) as exc:
            raise ValueError("Metadata must be JSON serializable") from exc
        if len(encoded) > MAX_METADATA_BYTES:
            raise ValueError("Metadata is too large")
        return value


class FXConversion(BaseModel):
    amount: Decimal = Field(..., gt=0, le=MAX_PAYMENT_AMOUNT)
    from_currency: str = Field(..., min_length=3, max_length=10, pattern=CURRENCY_PATTERN)
    to_currency: str = Field(..., min_length=3, max_length=10, pattern=CURRENCY_PATTERN)


def _user_id(current_user: dict) -> str:
    user_id = current_user.get("sub")
    if not isinstance(user_id, str) or not user_id:
        raise HTTPException(status_code=401, detail="Authenticated user has no subject")
    return user_id


def _payment_owner(result: Any) -> str | None:
    """Read the owner that this service stored in Pi payment metadata."""
    if not isinstance(result, dict):
        return None
    for candidate in (result, result.get("payment")):
        if isinstance(candidate, dict):
            metadata = candidate.get("metadata")
            if isinstance(metadata, dict):
                owner = metadata.get("user_id")
                if isinstance(owner, str) and owner:
                    return owner
    return None


def _require_owned_payment(result: Any, user_id: str):
    if _payment_owner(result) != user_id:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.post("/pi/create")
async def create_pi_payment(
    payment_data: PaymentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(verify_request),
):
    """Create a Pi payment stamped with the authenticated user's id."""
    user_id = _user_id(current_user)
    metadata = dict(payment_data.metadata)
    metadata["user_id"] = user_id  # server-controlled; client cannot override it
    try:
        result = await pi_service.create_payment(
            amount=float(payment_data.amount),
            memo=payment_data.memo,
            metadata=metadata,
        )
        return result
    except Exception:
        logger.exception("Pi payment creation failed")
        raise HTTPException(status_code=400, detail="Payment could not be created") from None


@router.get("/pi/{payment_id}")
async def get_pi_payment(
    payment_id: str,
    current_user: dict = Depends(verify_request),
):
    """Get a Pi payment only when its metadata belongs to the caller."""
    user_id = _user_id(current_user)
    try:
        result = await pi_service.get_payment(payment_id)
    except Exception:
        logger.exception("Pi payment lookup failed for payment %s", payment_id)
        raise HTTPException(status_code=404, detail="Payment not found") from None
    return _require_owned_payment(result, user_id)


@router.get("/fx/rates")
async def get_fx_rates(
    base: str = "USD",
    current_user: dict = Depends(verify_request),
):
    """Get FX rates (public market data, still requires authentication)."""
    try:
        rates = await fx_service.get_rates(base)
        return {"base": base, "rates": rates}
    except Exception:
        logger.exception("FX rate lookup failed")
        raise HTTPException(status_code=400, detail="Unable to load FX rates") from None


@router.post("/fx/convert")
async def convert_currency(
    conversion: FXConversion,
    current_user: dict = Depends(verify_request),
):
    """Convert between currencies (no per-user account resource is involved)."""
    try:
        result = await fx_service.convert(
            float(conversion.amount),
            conversion.from_currency,
            conversion.to_currency,
        )
        return {
            "amount": conversion.amount,
            "from_currency": conversion.from_currency,
            "to_currency": conversion.to_currency,
            "converted_amount": result,
        }
    except Exception:
        logger.exception("Currency conversion failed")
        raise HTTPException(status_code=400, detail="Currency conversion failed") from None
