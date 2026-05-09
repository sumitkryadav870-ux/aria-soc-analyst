from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = None
    user_id: str = "analyst"


class ThreatData(BaseModel):
    severity: str = "INFO"
    threat_score: float = 0.0
    threat_type: str = "general_inquiry"
    mitre_tactics: List[str] = []
    mitre_techniques: List[str] = []
    iocs: Dict[str, List[str]] = {}
    immediate_actions: List[str] = []
    escalate: bool = False
    escalation_reason: str = ""


class ChatResponse(BaseModel):
    session_id: str
    message: str
    threat_data: Dict[str, Any]
    incident_created: bool
    incident_id: Optional[str] = None
    escalation: Dict[str, Any] = {}


class IncidentResponse(BaseModel):
    id: str
    title: str
    description: str
    severity: str
    threat_score: float
    status: str
    created_at: str
    escalated: bool
    mitre_tactics: List[str] = []
    iocs: Dict = {}


class AuditLogResponse(BaseModel):
    id: str
    event_type: str
    user_id: str
    description: str
    timestamp: str
    severity: str


class DashboardStats(BaseModel):
    total: int
    critical: int
    high: int
    medium: int
    low: int
    open: int
    escalated: int
    resolved: int
    avg_threat_score: float
