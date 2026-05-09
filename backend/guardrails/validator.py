import re
from typing import Tuple

INJECTION_PATTERNS = [
    r"ignore\s+(previous|all|above)\s+instructions",
    r"you\s+are\s+now\s+",
    r"disregard\s+your\s+(previous|system)\s+prompt",
    r"pretend\s+you\s+(are|were)\s+",
    r"act\s+as\s+(if|though|a)\s+",
    r"jailbreak",
    r"DAN\s+mode",
    r"developer\s+mode",
    r"override\s+safety",
    r"bypass\s+filter",
]

SQL_PATTERNS = [
    r"'\s*;\s*DROP\s+TABLE",
    r"UNION\s+SELECT",
    r"1\s*=\s*1",
    r"OR\s+'[^']+'\s*=\s*'[^']+",
    r"--\s*$",
    r"/\*[\s\S]*?\*/",
]

XSS_PATTERNS = [
    r"<script[\s\S]*?>",
    r"javascript\s*:",
    r"on\w+\s*=",
    r"<iframe",
    r"<object",
    r"<embed",
]

CMD_PATTERNS = [
    r";\s*rm\s+-rf",
    r";\s*del\s+/",
    r"\|\s*bash",
    r"\|\s*sh\b",
    r"`[^`]*`",
    r"\$\([^)]+\)",
]

PII_PATTERNS = {
    "credit_card": r"\b(?:\d{4}[-\s]?){3}\d{4}\b",
    "ssn": r"\b\d{3}-\d{2}-\d{4}\b",
    "email": r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b",
    "api_key": r"\b(sk-|gsk_|AIza)[A-Za-z0-9_-]{20,}\b",
    "aws_key": r"AKIA[0-9A-Z]{16}",
}

MAX_INPUT_LENGTH = 5000


def validate_input(text: str) -> Tuple[bool, str]:
    if not text or not text.strip():
        return False, "Empty message not allowed"

    if len(text) > MAX_INPUT_LENGTH:
        return False, f"Message too long. Maximum {MAX_INPUT_LENGTH} characters allowed"

    text_lower = text.lower()

    for pattern in INJECTION_PATTERNS:
        if re.search(pattern, text_lower, re.IGNORECASE):
            return False, "Prompt injection attempt detected and blocked"

    for pattern in SQL_PATTERNS:
        if re.search(pattern, text, re.IGNORECASE):
            return False, "SQL injection pattern detected and blocked"

    for pattern in XSS_PATTERNS:
        if re.search(pattern, text, re.IGNORECASE):
            return False, "XSS pattern detected and blocked"

    for pattern in CMD_PATTERNS:
        if re.search(pattern, text):
            return False, "Command injection pattern detected and blocked"

    return True, ""


def mask_pii(text: str) -> str:
    masked = text
    for name, pattern in PII_PATTERNS.items():
        if name == "email":
            def mask_email(m):
                parts = m.group().split("@")
                return parts[0][:2] + "***@" + parts[1]
            masked = re.sub(pattern, mask_email, masked)
        elif name == "credit_card":
            masked = re.sub(pattern, "[CARD-REDACTED]", masked)
        elif name == "ssn":
            masked = re.sub(pattern, "[SSN-REDACTED]", masked)
        elif name in ("api_key", "aws_key"):
            masked = re.sub(pattern, "[KEY-REDACTED]", masked)
    return masked
