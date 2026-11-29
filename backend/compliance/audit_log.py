import hashlib
import json
import uuid
from typing import Any, Dict, Optional
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from backend.compliance.models import AuditLog

GENESIS_HASH = "0" * 64


def entry_content(log: AuditLog) -> Dict[str, Any]:
    """Canonical, content-only representation of an audit entry."""
    timestamp = log.timestamp
    return {
        "event_type": log.event_type,
        "user_id": log.user_id,
        "action": log.action,
        "resource_type": log.resource_type,
        "resource_id": log.resource_id,
        "details": log.details or {},
        "ip_address": log.ip_address,
        "user_agent": log.user_agent,
        "timestamp": timestamp.isoformat() if hasattr(timestamp, "isoformat") else timestamp,
    }


def compute_entry_hash(previous_hash: str, content: Dict[str, Any]) -> str:
    """Hash the previous entry's hash plus this entry's content."""
    canonical = json.dumps(content, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(f"{previous_hash}|{canonical}".encode("utf-8")).hexdigest()


class AuditLogService:
    """Append-only SHA-256 hash-chained audit log service."""

    async def log_event(
        self,
        db: AsyncSession,
        event_type: str,
        user_id: str,
        action: str,
        resource_type: str,
        resource_id: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ) -> AuditLog:
        """Append an entry whose hash covers the previous hash and its content."""
        previous_hash = await self._get_latest_hash(db)

        log_entry = AuditLog(
            id=str(uuid.uuid4()),
            event_type=event_type,
            user_id=user_id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            details=details or {},
            ip_address=ip_address,
            user_agent=user_agent,
            previous_hash=previous_hash,
            timestamp=datetime.utcnow()
        )
        log_entry.hash = self._calculate_hash(log_entry)
        # Signatures were never actually implemented; the chain is the control.
        log_entry.signature = None

        db.add(log_entry)
        await db.commit()
        await db.refresh(log_entry)

        return log_entry

    async def verify_chain(self, db: AsyncSession) -> bool:
        """Recompute every hash and every link from the genesis hash."""
        result = await db.execute(
            select(AuditLog).order_by(AuditLog.timestamp.asc())
        )
        logs = result.scalars().all()

        expected_previous = GENESIS_HASH
        for log in logs:
            if log.previous_hash != expected_previous:
                return False
            if self._calculate_hash(log) != log.hash:
                return False
            expected_previous = log.hash
        return True

    async def export_logs(
        self,
        db: AsyncSession,
        start_date: datetime,
        end_date: datetime,
        format: str = "json"
    ) -> str:
        result = await db.execute(
            select(AuditLog)
            .where(AuditLog.timestamp >= start_date)
            .where(AuditLog.timestamp <= end_date)
            .order_by(AuditLog.timestamp.asc())
        )
        logs = result.scalars().all()

        if format == "json":
            return json.dumps([
                {
                    "id": log.id,
                    "timestamp": log.timestamp.isoformat(),
                    "event_type": log.event_type,
                    "user_id": log.user_id,
                    "action": log.action,
                    "resource_type": log.resource_type,
                    "resource_id": log.resource_id,
                    "details": log.details,
                    "ip_address": log.ip_address,
                    "hash": log.hash,
                    "previous_hash": log.previous_hash
                }
                for log in logs
            ], indent=2)

        elif format == "csv":
            import csv
            from io import StringIO

            output = StringIO()
            writer = csv.writer(output)
            writer.writerow([
                "ID", "Timestamp", "Event Type", "User ID", "Action",
                "Resource Type", "Resource ID", "IP Address", "Hash", "Previous Hash"
            ])
            for log in logs:
                writer.writerow([
                    log.id,
                    log.timestamp.isoformat(),
                    log.event_type,
                    log.user_id,
                    log.action,
                    log.resource_type,
                    log.resource_id,
                    log.ip_address,
                    log.hash,
                    log.previous_hash
                ])
            return output.getvalue()

        return ""

    def _calculate_hash(self, log: AuditLog) -> str:
        return compute_entry_hash(log.previous_hash or GENESIS_HASH, entry_content(log))

    async def _get_latest_hash(self, db: AsyncSession) -> str:
        result = await db.execute(
            select(AuditLog)
            .order_by(AuditLog.timestamp.desc())
            .limit(1)
        )
        latest = result.scalar_one_or_none()
        return latest.hash if latest else GENESIS_HASH


# Initialize global service
audit_log_service = AuditLogService()
