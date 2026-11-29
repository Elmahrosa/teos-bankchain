from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from backend.core.database import get_db
from backend.core.security import verify_request
from backend.payments.pi_service import PiNetworkService
from backend.payments.fx_service import FXService
from pydantic import BaseModel
from typing import Any, Dict

router = APIRouter()
pi_service = PiNetworkService()
fx_service = FXService()

class PaymentCreate(BaseModel):
    amount: float
    currency: str
    memo: str
    metadata: Dict

class FXConversion(BaseModel):
    amount: float
    from_currency: str
    to_currency: str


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
    current_user: dict = Depends(verify_request)
):
    """Create a Pi payment stamped with the authenticated user's id."""
    user_id = _user_id(current_user)
    metadata = dict(payment_data.metadata)
    metadata["user_id"] = user_id  # server-controlled; client cannot override it
    try:
        result = await pi_service.create_payment(
            amount=payment_data.amount,
            memo=payment_data.memo,
            metadata=metadata
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/pi/{payment_id}")
async def get_pi_payment(
    payment_id: str,
    current_user: dict = Depends(verify_request)
):
    """Get a Pi payment only when its metadata belongs to the caller."""
    user_id = _user_id(current_user)
    try:
        result = await pi_service.get_payment(payment_id)
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))
    return _require_owned_payment(result, user_id)


@router.get("/fx/rates")
async def get_fx_rates(
    base: str = "USD",
    current_user: dict = Depends(verify_request)
):
    """Get FX rates (public market data, still requires authentication)."""
    try:
        rates = await fx_service.get_rates(base)
        return {"base": base, "rates": rates}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/fx/convert")
async def convert_currency(
    conversion: FXConversion,
    current_user: dict = Depends(verify_request)
):
    """Convert between currencies (no per-user account resource is involved)."""
    try:
        result = await fx_service.convert(
            conversion.amount,
            conversion.from_currency,
            conversion.to_currency
        )
        return {
            "amount": conversion.amount,
            "from_currency": conversion.from_currency,
            "to_currency": conversion.to_currency,
            "converted_amount": result
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
