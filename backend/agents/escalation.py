from sqlalchemy import insert, update
from sqlalchemy.ext.asyncio import AsyncSession
from database import escalations, incidents
from datetime import datetime
import json
import uuid

PLAYBOOKS = {
    "CRITICAL": {
        "level": 4,
        "teams": ["CISO", "Security Incident Response Team", "IT Director", "Legal"],
        "sla_minutes": 15,
        "actions": [
            "Immediately isolate all affected systems from the network",
            "Activate the Incident Response Plan (IRP)",
            "Brief CISO and executive team within 15 minutes",
            "Engage external forensics team if needed",
            "Preserve all evidence (memory dumps, logs, disk images)",
            "Initiate business continuity procedures",
        ],
    },
    "HIGH": {
        "level": 3,
        "teams": ["SOC Lead", "Security Engineering", "Affected System Owners"],
        "sla_minutes": 60,
        "actions": [
            "Investigate root cause immediately",
            "Block malicious IPs and domains at perimeter",
            "Collect and preserve all relevant logs",
            "Perform threat hunting across environment",
            "Prepare detailed incident report",
            "Notify affected stakeholders",
        ],
    },
    "MEDIUM": {
        "level": 2,
        "teams": ["SOC Tier-2 Analyst", "System Owner"],
        "sla_minutes": 240,
        "actions": [
            "Conduct thorough investigation and document findings",
            "Implement recommended countermeasures",
            "Monitor for escalation indicators",
            "Update threat intelligence feeds",
        ],
    },
}


class EscalationEngine:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def evaluate_and_escalate(self, incident_id: str, severity: str, threat_score: float) -> dict:
        should_escalate = threat_score >= 5.0 or severity in ("CRITICAL", "HIGH")

        if not should_escalate:
            return {"escalated": False}

        playbook = PLAYBOOKS.get(severity, PLAYBOOKS["HIGH"])
        esc_id = str(uuid.uuid4())
        reason = f"Threat score {threat_score:.1f} - {severity} severity requires immediate attention"

        await self.db.execute(
            insert(escalations).values(
                id=esc_id,
                incident_id=incident_id,
                escalation_level=playbook["level"],
                reason=reason,
                notified_teams=json.dumps(playbook["teams"]),
                created_at=datetime.utcnow(),
                acknowledged=False,
            )
        )

        await self.db.execute(
            update(incidents)
            .where(incidents.c.id == incident_id)
            .values(
                status="ESCALATED",
                escalated=True,
                escalation_reason=reason,
                updated_at=datetime.utcnow(),
            )
        )

        return {
            "escalated": True,
            "escalation_id": esc_id,
            "level": playbook["level"],
            "teams_notified": playbook["teams"],
            "sla_minutes": playbook["sla_minutes"],
            "recommended_actions": playbook["actions"],
            "reason": reason,
        }
