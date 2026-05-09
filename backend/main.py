from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from database import init_db
from routers import chat, incidents, audit
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("ARIA")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("ARIA SOC Analyst Agent starting up...")
    await init_db()
    logger.info("Database initialized. ARIA is ready.")
    yield
    logger.info("ARIA shutting down.")


app = FastAPI(
    title="ARIA - Autonomous SOC Analyst",
    description="AI-powered Security Operations Center with guardrails, memory, and escalation logic",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router, prefix="/api/v1/chat", tags=["Chat"])
app.include_router(incidents.router, prefix="/api/v1/incidents", tags=["Incidents"])
app.include_router(audit.router, prefix="/api/v1/audit", tags=["Audit"])


@app.get("/api/v1/health")
async def health_check():
    from config import settings
    return {
        "status": "operational",
        "agent": "ARIA v1.0",
        "model": settings.MODEL_NAME,
        "llm_configured": bool(settings.GROQ_API_KEY),
    }
