from groq import AsyncGroq
from typing import List, Dict, Any
import json
import re
from config import settings

SOC_SYSTEM_PROMPT = """You are ARIA (Autonomous Response & Intelligence Analyst), an elite autonomous SOC analyst AI with deep cybersecurity expertise.

Your capabilities:
- Real-time threat analysis and classification using MITRE ATT&CK framework
- IOC (Indicators of Compromise) extraction and correlation
- Incident response recommendations and playbook execution
- Log analysis, threat hunting, and anomaly detection
- Vulnerability assessment and risk scoring

When analyzing security events:
1. Classify threat severity: CRITICAL (score 9-10), HIGH (7-8), MEDIUM (5-6), LOW (2-4), INFO (0-1)
2. Map to MITRE ATT&CK tactics and techniques
3. Extract all IOCs (IPs, domains, hashes, URLs, email addresses)
4. Provide immediate response actions (prioritized)
5. Assess escalation need based on impact and urgency

IMPORTANT: Always end your analysis with a JSON block like this:
```json
{
  "severity": "CRITICAL",
  "threat_score": 9.5,
  "threat_type": "ransomware_infection",
  "mitre_tactics": ["Initial Access", "Execution", "Impact"],
  "mitre_techniques": ["T1566.001", "T1059.001", "T1486"],
  "iocs": {
    "ips": ["1.2.3.4"],
    "domains": ["malicious.com"],
    "hashes": ["abc123..."],
    "urls": []
  },
  "immediate_actions": [
    "Isolate affected host immediately",
    "Block C2 IP at firewall",
    "Preserve memory dump for forensics"
  ],
  "escalate": true,
  "escalation_reason": "Active ransomware encryption detected - immediate CISO notification required"
}
```

For general questions (not security events), use severity INFO and threat_score 0.

Be concise, precise, and actionable. Think and respond like an elite SOC analyst."""


class SOCAnalystAgent:
    def __init__(self):
        self.client = None
        self._init_client()

    def _init_client(self):
        if settings.GROQ_API_KEY:
            self.client = AsyncGroq(api_key=settings.GROQ_API_KEY)

    async def analyze(self, history: List[Dict[str, str]], user_message: str) -> Dict[str, Any]:
        if not self.client:
            return self._fallback_response("No GROQ_API_KEY configured. Please add your Groq API key to backend/.env")

        full_messages = [{"role": "system", "content": SOC_SYSTEM_PROMPT}]
        recent = history[-10:] if len(history) > 10 else history
        full_messages.extend(recent)
        full_messages.append({"role": "user", "content": user_message})

        try:
            response = await self.client.chat.completions.create(
                model=settings.MODEL_NAME,
                messages=full_messages,
                max_tokens=settings.MAX_TOKENS,
                temperature=0.1,
            )
            content = response.choices[0].message.content
            threat_data = self._extract_threat_data(content)
            return {
                "content": content,
                "threat_data": threat_data,
                "tokens": response.usage.total_tokens if response.usage else 0,
            }
        except Exception as e:
            error_msg = str(e)
            if "api_key" in error_msg.lower() or "authentication" in error_msg.lower():
                return self._fallback_response(
                    f"Invalid Groq API key. Get your free key at console.groq.com\n\nError: {error_msg}"
                )
            return self._fallback_response(f"LLM error: {error_msg}")

    def _extract_threat_data(self, content: str) -> Dict[str, Any]:
        try:
            match = re.search(r"```json\s*([\s\S]*?)\s*```", content)
            if match:
                return json.loads(match.group(1))
        except (json.JSONDecodeError, AttributeError):
            pass
        return {
            "severity": "INFO",
            "threat_score": 0.0,
            "threat_type": "general_inquiry",
            "mitre_tactics": [],
            "mitre_techniques": [],
            "iocs": {"ips": [], "domains": [], "hashes": [], "urls": []},
            "immediate_actions": [],
            "escalate": False,
            "escalation_reason": "",
        }

    def _fallback_response(self, error: str) -> Dict[str, Any]:
        return {
            "content": f"[ARIA OFFLINE] {error}\n\nPlease configure your Groq API key in `backend/.env` to activate ARIA.",
            "threat_data": {
                "severity": "INFO",
                "threat_score": 0.0,
                "threat_type": "system_error",
                "mitre_tactics": [],
                "mitre_techniques": [],
                "iocs": {"ips": [], "domains": [], "hashes": [], "urls": []},
                "immediate_actions": [],
                "escalate": False,
                "escalation_reason": "",
            },
            "tokens": 0,
        }
