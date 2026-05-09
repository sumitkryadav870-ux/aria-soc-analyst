from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from database import get_db, incidents, escalations
from datetime import datetime
import json

router = APIRouter()


def _format_incident(row) -> dict:
    tactics = []
    iocs = {}
    try:
        tactics = json.loads(row.mitre_tactics or "[]")
    except Exception:
        pass
    try:
        iocs = json.loads(row.iocs or "{}")
    except Exception:
        pass
    return {
        "id": row.id,
        "title": row.title,
        "description": row.description,
        "severity": row.severity,
        "threat_score": row.threat_score,
        "status": row.status,
        "created_at": str(row.created_at),
        "escalated": bool(row.escalated),
        "mitre_tactics": tactics,
        "iocs": iocs,
    }


@router.get("/")
async def list_incidents(
    status: str = None,
    severity: str = None,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
):
    query = select(incidents).order_by(incidents.c.created_at.desc()).limit(limit)
    if status:
        query = query.where(incidents.c.status == status)
    if severity:
        query = query.where(incidents.c.severity == severity)
    result = await db.execute(query)
    return [_format_incident(r) for r in result.fetchall()]


@router.get("/stats")
async def get_stats(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(incidents))
    rows = result.fetchall()
    if not rows:
        return {"total": 0, "critical": 0, "high": 0, "medium": 0, "low": 0,
                "open": 0, "escalated": 0, "resolved": 0, "avg_threat_score": 0}
    return {
        "total": len(rows),
        "critical": sum(1 for r in rows if r.severity == "CRITICAL"),
        "high": sum(1 for r in rows if r.severity == "HIGH"),
        "medium": sum(1 for r in rows if r.severity == "MEDIUM"),
        "low": sum(1 for r in rows if r.severity == "LOW"),
        "open": sum(1 for r in rows if r.status == "OPEN"),
        "escalated": sum(1 for r in rows if r.escalated),
        "resolved": sum(1 for r in rows if r.status == "RESOLVED"),
        "avg_threat_score": round(sum(r.threat_score for r in rows) / len(rows), 2),
    }


@router.get("/{incident_id}")
async def get_incident(incident_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(incidents).where(incidents.c.id == incident_id))
    row = result.fetchone()
    if not row:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Incident not found")
    return _format_incident(row)


@router.put("/{incident_id}/status")
async def update_status(incident_id: str, body: dict, db: AsyncSession = Depends(get_db)):
    new_status = body.get("status", "INVESTIGATING")
    await db.execute(
        update(incidents)
        .where(incidents.c.id == incident_id)
        .values(status=new_status, updated_at=datetime.utcnow())
    )
    await db.commit()
    return {"success": True, "status": new_status}


@router.get("/{incident_id}/escalations")
async def get_escalations(incident_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(escalations).where(escalations.c.incident_id == incident_id)
    )
    rows = result.fetchall()
    return [
        {
            "id": r.id,
            "level": r.escalation_level,
            "reason": r.reason,
            "teams": json.loads(r.notified_teams or "[]"),
            "created_at": str(r.created_at),
            "acknowledged": bool(r.acknowledged),
        }
        for r in rows
    ]
