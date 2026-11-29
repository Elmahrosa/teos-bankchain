import asyncio
from datetime import datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock

from backend.compliance.audit_log import (
    GENESIS_HASH,
    AuditLogService,
    compute_entry_hash,
    entry_content,
)


class FakeResult:
    def __init__(self, rows):
        self.rows = rows

    def scalars(self):
        return self

    def all(self):
        return self.rows


def make_log(previous_hash, **overrides):
    fields = {
        "id": "entry-1",
        "event_type": "login",
        "user_id": "user-a",
        "action": "authenticate",
        "resource_type": "session",
        "resource_id": "user-a",
        "details": {"channel": "pi"},
        "ip_address": None,
        "user_agent": None,
        "timestamp": datetime(2026, 1, 1),
        "previous_hash": previous_hash,
    }
    fields.update(overrides)
    log = SimpleNamespace(**fields)
    log.hash = compute_entry_hash(previous_hash, entry_content(log))
    return log


def test_hash_covers_previous_hash_and_content():
    first = make_log(GENESIS_HASH)
    second = make_log(first.hash)

    assert first.hash != GENESIS_HASH
    assert second.hash != first.hash
    assert compute_entry_hash(first.hash, entry_content(second)) == second.hash
    assert compute_entry_hash(GENESIS_HASH, entry_content(second)) != second.hash
    assert compute_entry_hash(first.hash, {**entry_content(second), "action": "tampered"}) != second.hash


def test_verify_chain_detects_broken_link_and_tampered_content():
    service = AuditLogService()
    first = make_log(GENESIS_HASH)
    second = make_log(first.hash)
    db = SimpleNamespace(execute=AsyncMock(return_value=FakeResult([first, second])))

    assert asyncio.run(service.verify_chain(db)) is True

    broken_link = make_log(GENESIS_HASH)
    db.execute = AsyncMock(return_value=FakeResult([first, broken_link]))
    assert asyncio.run(service.verify_chain(db)) is False

    tampered = make_log(first.hash)
    tampered.details = {"channel": "attacker"}
    db.execute = AsyncMock(return_value=FakeResult([first, tampered]))
    assert asyncio.run(service.verify_chain(db)) is False
