from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from backend.core.database import get_db
from backend.core.security import verify_request
from backend.ledger.service import (
    AccountNotFound,
    IdempotencyConflict,
    LedgerService,
    TransactionRejected,
)
from backend.ledger.schemas import (
    AccountCreate,
    AccountResponse,
    TransactionCreate,
    TransactionResponse
)

router = APIRouter()


def _user_id(current_user: dict) -> str:
    """The authenticated subject; deny requests without one."""
    user_id = current_user.get("sub")
    if not isinstance(user_id, str) or not user_id:
        raise HTTPException(status_code=401, detail="Authenticated user has no subject")
    return user_id


def _require_owned_account(account, user_id: str):
    """Do not reveal the existence of another user's account."""
    if account is None or getattr(account, "user_id", None) != user_id:
        raise HTTPException(status_code=404, detail="Account not found")
    return account


@router.post("/accounts", response_model=AccountResponse)
async def create_account(
    account_data: AccountCreate,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(verify_request)
):
    """Create an account owned by the authenticated user."""
    user_id = _user_id(current_user)
    if account_data.user_id and account_data.user_id != user_id:
        raise HTTPException(status_code=403, detail="Cannot create an account for another user")
    account_data = account_data.model_copy(update={"user_id": user_id})
    account = await LedgerService.create_account(db, account_data)
    return account


@router.get("/accounts/{account_id}", response_model=AccountResponse)
async def get_account(
    account_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(verify_request)
):
    """Get an account only if it belongs to the authenticated user."""
    user_id = _user_id(current_user)
    account = await LedgerService.get_account(db, account_id)
    return _require_owned_account(account, user_id)


@router.get("/accounts", response_model=List[AccountResponse])
async def get_user_accounts(
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(verify_request)
):
    """Get all accounts for the authenticated user."""
    user_id = _user_id(current_user)
    accounts = await LedgerService.get_user_accounts(db, user_id)
    return accounts


@router.post("/transactions", response_model=TransactionResponse)
async def create_transaction(
    transaction_data: TransactionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(verify_request)
):
    """Create a transaction only on an account owned by the caller."""
    user_id = _user_id(current_user)
    account = await LedgerService.get_account(db, transaction_data.account_id)
    _require_owned_account(account, user_id)
    try:
        # The service re-checks ownership under a row lock and enforces
        # amount, currency, balance and idempotency in the same transaction.
        transaction = await LedgerService.create_transaction(db, transaction_data, user_id)
    except AccountNotFound as exc:
        raise HTTPException(status_code=404, detail="Account not found") from exc
    except IdempotencyConflict as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except TransactionRejected as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return transaction
