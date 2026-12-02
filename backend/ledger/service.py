import uuid
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from backend.ledger.models import (
    Account,
    Transaction,
    TransactionStatus,
    TransactionType,
)
from backend.ledger.schemas import MAX_TRANSACTION_AMOUNT, AccountCreate, TransactionCreate


DEBIT_TYPES = frozenset(
    {TransactionType.WITHDRAWAL, TransactionType.TRANSFER, TransactionType.EXCHANGE}
)
TYPE_ALIASES = {"credit": TransactionType.DEPOSIT, "debit": TransactionType.WITHDRAWAL}


class TransactionRejected(ValueError):
    """Base class for validation failures raised by the ledger service."""


class AccountNotFound(TransactionRejected):
    """The account is missing or does not belong to the caller."""


class CurrencyMismatch(TransactionRejected):
    """The requested currency does not match the account."""


class InsufficientFunds(TransactionRejected):
    """A debit would take the account below zero."""


class IdempotencyConflict(TransactionRejected):
    """The idempotency key was already used with a different payload."""


def _validated_amount(value: object) -> Decimal:
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError) as exc:
        raise TransactionRejected("Invalid transaction amount") from exc
    if not amount.is_finite() or amount <= 0 or amount > MAX_TRANSACTION_AMOUNT:
        raise TransactionRejected("Amount must be greater than zero and within the allowed limit")
    return amount


def _validated_type(value: object) -> TransactionType:
    raw = str(value).strip().lower()
    if raw in TYPE_ALIASES:
        return TYPE_ALIASES[raw]
    try:
        return TransactionType(raw)
    except ValueError as exc:
        raise TransactionRejected("Unsupported transaction type") from exc


def _validated_currency(value: object) -> str:
    currency = str(value).strip().upper()
    if not 3 <= len(currency) <= 10:
        raise TransactionRejected("Invalid currency")
    return currency


class LedgerService:
    """Service for ledger operations"""

    @staticmethod
    async def create_account(db: AsyncSession, account_data: AccountCreate) -> Account:
        """Create new account"""
        account = Account(
            id=str(uuid.uuid4()),
            user_id=account_data.user_id,
            account_type=account_data.account_type,
            currency=account_data.currency,
            balance=0,
        )
        db.add(account)
        await db.flush()
        return account

    @staticmethod
    async def get_account(db: AsyncSession, account_id: str) -> Optional[Account]:
        """Get account by ID"""
        result = await db.execute(select(Account).where(Account.id == account_id))
        return result.scalar_one_or_none()

    @staticmethod
    async def get_user_accounts(db: AsyncSession, user_id: str) -> List[Account]:
        """Get all accounts for a user"""
        result = await db.execute(select(Account).where(Account.user_id == user_id))
        return result.scalars().all()

    @staticmethod
    async def create_transaction(
        db: AsyncSession,
        transaction_data: TransactionCreate,
        caller_user_id: str,
    ) -> Transaction:
        """Create a transaction atomically, with balance and replay checks."""
        amount = _validated_amount(transaction_data.amount)
        transaction_type = _validated_type(transaction_data.type)
        currency = _validated_currency(transaction_data.currency)
        idempotency_key = str(getattr(transaction_data, "idempotency_key", "") or "").strip()
        if not idempotency_key:
            raise TransactionRejected("Idempotency key is required")

        if db.in_transaction():
            return await LedgerService._create_locked(
                db, transaction_data, caller_user_id, amount, transaction_type, currency, idempotency_key
            )

        async with db.begin():
            return await LedgerService._create_locked(
                db, transaction_data, caller_user_id, amount, transaction_type, currency, idempotency_key
            )

    @staticmethod
    def _idempotency_payload_matches(
        original: Transaction,
        *,
        account_id: str,
        amount: Decimal,
        currency: str,
        transaction_type: TransactionType,
        from_address: Optional[str],
        to_address: Optional[str],
        reference: Optional[str],
    ) -> bool:
        """True when a replay carries the same business payload as the original."""

        def same_optional(original_value: object, new_value: object) -> bool:
            left = None if original_value is None else str(original_value)
            right = None if new_value is None else str(new_value)
            return left == right

        original_amount = Decimal(str(original.amount))
        original_currency = str(original.currency).strip().upper()
        original_type = original.type
        if isinstance(original_type, str):
            original_type = _validated_type(original_type)
        return (
            str(original.account_id) == str(account_id)
            and original_amount == amount
            and original_currency == currency
            and original_type == transaction_type
            and same_optional(getattr(original, "from_address", None), from_address)
            and same_optional(getattr(original, "to_address", None), to_address)
            and same_optional(getattr(original, "reference", None), reference)
        )

    @staticmethod
    async def _create_locked(
        db: AsyncSession,
        transaction_data: TransactionCreate,
        caller_user_id: str,
        amount: Decimal,
        transaction_type: TransactionType,
        currency: str,
        idempotency_key: str,
    ) -> Transaction:
        """Run inside a single DB transaction; the account row is locked."""
        # Lock and verify ownership before any idempotency replay lookup so a
        # caller cannot probe or replay another user's transaction by key.
        result = await db.execute(
            select(Account).where(Account.id == transaction_data.account_id).with_for_update()
        )
        account = result.scalar_one_or_none()
        if account is None or str(account.user_id) != str(caller_user_id):
            raise AccountNotFound("Account not found")

        replay = await db.execute(
            select(Transaction).where(
                Transaction.user_id == caller_user_id,
                Transaction.idempotency_key == idempotency_key,
            )
        )
        original = replay.scalar_one_or_none()
        if original is not None:
            if not LedgerService._idempotency_payload_matches(
                original,
                account_id=transaction_data.account_id,
                amount=amount,
                currency=currency,
                transaction_type=transaction_type,
                from_address=transaction_data.from_address,
                to_address=transaction_data.to_address,
                reference=transaction_data.reference,
            ):
                raise IdempotencyConflict(
                    "Idempotency key already used with a different payload"
                )
            return original

        if str(account.currency).strip().upper() != currency:
            raise CurrencyMismatch("Currency does not match the account")

        balance = Decimal(str(account.balance if account.balance is not None else 0))
        if transaction_type in DEBIT_TYPES:
            if balance < amount:
                raise InsufficientFunds("Insufficient balance")
            account.balance = balance - amount
        else:
            account.balance = balance + amount
        account.updated_at = datetime.now(timezone.utc)

        transaction = Transaction(
            id=str(uuid.uuid4()),
            user_id=caller_user_id,
            account_id=transaction_data.account_id,
            type=transaction_type,
            amount=amount,
            currency=currency,
            from_address=transaction_data.from_address,
            to_address=transaction_data.to_address,
            reference=transaction_data.reference,
            metadata_json=transaction_data.metadata,
            idempotency_key=idempotency_key,
        )
        db.add(transaction)
        try:
            await db.flush()
        except IntegrityError as exc:
            message = str(getattr(exc, "orig", exc))
            if (
                "uq_transactions_user_idempotency_key" in message
                or "idempotency_key" in message
            ):
                raise IdempotencyConflict(
                    "Idempotency key already used with a different payload"
                ) from exc
            raise
        return transaction

    @staticmethod
    async def update_transaction_status(
        db: AsyncSession,
        transaction_id: str,
        status: TransactionStatus,
    ) -> Optional[Transaction]:
        """Update transaction status"""
        result = await db.execute(
            select(Transaction).where(Transaction.id == transaction_id)
        )
        transaction = result.scalar_one_or_none()

        if transaction:
            transaction.status = status
            await db.flush()

        return transaction
