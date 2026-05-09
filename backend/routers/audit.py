from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from database import get_db, audit_logs
import json

router = APIRouter()


@router.get("/logs")
async def get_logs(
    limit: int = 100,
    severity: str = None,
    event_type: str = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(audit_logs).order_by(audit_logs.c.timestamp.desc()).limit(limit)
    if severity:
        query = query.where(audit_logs.c.severity == severity)
    if event_type:
        query = query.where(audit_logs.c.event_type == event_type)
    result = await db.execute(query)
    return [
        {
            "id": r.id,
            "event_type": r.event_type,
            "user_id": r.user_id,
            "description": r.description,
            "timestamp": str(r.timestamp),
            "severity": r.severity,
            "meta": json.loads(r.meta or "{}"),
        }
        for r in result.fetchall()
    ]


@router.get("/stats")
async def get_stats(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(audit_logs))
    logs = result.fetchall()
    by_type = {}
    by_severity = {}
    for log in logs:
        by_type[log.event_type] = by_type.get(log.event_type, 0) + 1
        by_severity[log.severity] = by_severity.get(log.severity, 0) + 1
    return {
        "total_events": len(logs),
        "by_event_type": by_type,
        "by_severity": by_severity,
    }
