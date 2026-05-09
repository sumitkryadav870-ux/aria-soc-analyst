from pydantic_settings import BaseSettings, SettingsConfigDict
from pathlib import Path

# Resolve .env absolute path relative to this file so it works from any working directory
_ENV_FILE = str(Path(__file__).parent / ".env")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=_ENV_FILE, env_file_encoding="utf-8", extra="ignore")

    GROQ_API_KEY: str = ""
    JWT_SECRET_KEY: str = "dev-secret-key-change-in-production"
    MODEL_NAME: str = "llama-3.3-70b-versatile"
    MAX_TOKENS: int = 2048
    RATE_LIMIT_PER_MINUTE: int = 30
    ESCALATION_THRESHOLD: float = 6.0
    ESCALATION_CRITICAL: float = 8.5


# Create once at import time — no lru_cache needed
settings = Settings()
