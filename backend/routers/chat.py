from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, insert
from database import get_db, conversations, messages, incidents, audit_logs
from models import ChatMessage
from agents.soc_analyst import SOCAnalystAgent
from agents.escalation import EscalationEngine
from guardrails.validator import validate_input, mask_pii
from datetime import datetime
import json
import uuid

router = APIRouter()
agent = SOCAnalystAgent()


@router.post("/send")
async def send_message(chat: ChatMessage, db: AsyncSession = Depends(get_db)):
    is_valid, reason = validate_input(chat.message)
    if not is_valid:
        await db.execute(
            insert(audit_logs).values(
                id=str(uuid.uuid4()),
                event_type="BLOCKED_INPUT",
                user_id=chat.user_id,
                description=f"Blocked: {reason}",
                meta=json.dumps({"reason": reason}),
                timestamp=datetime.utcnow(),
                severity="WARNING",
            )
        )
        await db.commit()
        raise HTTPException(status_code=400, detail=reason)

    session_id = chat.session_id or str(uuid.uuid4())

    conv_result = await db.execute(
        select(conversations).where(conversations.c.id == session_id)
    )
    if not conv_result.fetchone():
        await db.execute(
            insert(conversations).values(
                id=session_id,
                user_id=chat.user_id,
                created_at=datetime.utcnow(),
                title=chat.message[:60],
            )
        )

    history_result = await db.execute(
        select(messages)
        .where(messages.c.conversation_id == session_id)
        .order_by(messages.c.timestamp)
        .limit(20)
    )
    history = [{"role": r.role, "content": r.content} for r in history_result.fetchall()]

    result = await agent.analyze(history, chat.message)
    threat_data = result["threat_data"]
    response_content = result["content"]

    await db.execute(
        insert(messages).values(
            id=str(uuid.uuid4()),
            conversation_id=session_id,
            role="user",
            content=mask_pii(chat.message),
            timestamp=datetime.utcnow(),
            threat_score=0.0,
        )
    )
    await db.execute(
        insert(messages).values(
            id=str(uuid.uuid4()),
            conversation_id=session_id,
            role="assistant",
            content=response_content,
            timestamp=datetime.utcnow(),
            threat_score=threat_data.get("threat_score", 0.0),
        )
    )

    incident_created = False
    incident_id = None
    escalation_result = {}

    if threat_data.get("threat_score", 0) >= 3.0 and threat_data.get("threat_type") != "general_inquiry":
        incident_id = str(uuid.uuid4())
        severity = threat_data.get("severity", "INFO")

        await db.execute(
            insert(incidents).values(
                id=incident_id,
                title=f"{threat_data.get('threat_type', 'Unknown').replace('_', ' ').title()} [{severity}]",
                description=chat.message[:500],
                severity=severity,
                threat_score=threat_data.get("threat_score", 0.0),
                status="OPEN",
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
                escalated=False,
                conversation_id=session_id,
                mitre_tactics=json.dumps(threat_data.get("mitre_tactics", [])),
                mitre_techniques=json.dumps(threat_data.get("mitre_techniques", [])),
                iocs=json.dumps(threat_data.get("iocs", {})),
            )
        )
        incident_created = True

        if threat_data.get("escalate") or threat_data.get("threat_score", 0) >= 6.0:
            esc_engine = EscalationEngine(db)
            escalation_result = await esc_engine.evaluate_and_escalate(
                incident_id, severity, threat_data.get("threat_score", 0)
            )

    log_severity = "CRITICAL" if threat_data.get("threat_score", 0) >= 8.5 else \
                   "WARNING" if threat_data.get("threat_score", 0) >= 5.0 else "INFO"

    await db.execute(
        insert(audit_logs).values(
            id=str(uuid.uuid4()),
            event_type="CHAT_ANALYSIS",
            user_id=chat.user_id,
            description=f"Analysis complete. Score: {threat_data.get('threat_score', 0):.1f} | Severity: {threat_data.get('severity')}",
            meta=json.dumps({
                "session_id": session_id,
                "severity": threat_data.get("severity"),
                "incident_id": incident_id,
                "tokens": result.get("tokens", 0),
            }),
            timestamp=datetime.utcnow(),
            severity=log_severity,
        )
    )

    await db.commit()

    return {
        "session_id": session_id,
        "message": response_content,
        "threat_data": threat_data,
        "incident_created": incident_created,
        "incident_id": incident_id,
        "escalation": escalation_result,
    }


@router.get("/history/{session_id}")
async def get_history(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(messages)
        .where(messages.c.conversation_id == session_id)
        .order_by(messages.c.timestamp)
    )
    return [
        {"role": r.role, "content": r.content, "timestamp": str(r.timestamp), "threat_score": r.threat_score}
        for r in result.fetchall()
    ]
