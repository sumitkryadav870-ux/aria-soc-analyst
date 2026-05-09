from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy import MetaData, Table, Column, String, Float, DateTime, Text, Integer, Boolean, ForeignKey

DATABASE_URL = "sqlite+aiosqlite:///./soc_agent.db"

engine = create_async_engine(DATABASE_URL, echo=False)
async_session = async_sessionmaker(engine, expire_on_commit=False)

metadata = MetaData()

conversations = Table(
    "conversations", metadata,
    Column("id", String, primary_key=True),
    Column("user_id", String),
    Column("created_at", DateTime),
    Column("title", String, nullable=True),
)

messages = Table(
    "messages", metadata,
    Column("id", String, primary_key=True),
    Column("conversation_id", String, ForeignKey("conversations.id")),
    Column("role", String),
    Column("content", Text),
    Column("timestamp", DateTime),
    Column("threat_score", Float, default=0.0),
)

incidents = Table(
    "incidents", metadata,
    Column("id", String, primary_key=True),
    Column("title", String),
    Column("description", Text),
    Column("severity", String),
    Column("threat_score", Float),
    Column("status", String, default="OPEN"),
    Column("created_at", DateTime),
    Column("updated_at", DateTime),
    Column("escalated", Boolean, default=False),
    Column("escalation_reason", Text, nullable=True),
    Column("conversation_id", String, nullable=True),
    Column("mitre_tactics", Text, nullable=True),
    Column("mitre_techniques", Text, nullable=True),
    Column("iocs", Text, nullable=True),
)

audit_logs = Table(
    "audit_logs", metadata,
    Column("id", String, primary_key=True),
    Column("event_type", String),
    Column("user_id", String),
    Column("description", Text),
    Column("meta", Text, nullable=True),
    Column("timestamp", DateTime),
    Column("severity", String, default="INFO"),
)

escalations = Table(
    "escalations", metadata,
    Column("id", String, primary_key=True),
    Column("incident_id", String, ForeignKey("incidents.id")),
    Column("escalation_level", Integer),
    Column("reason", Text),
    Column("notified_teams", Text),
    Column("created_at", DateTime),
    Column("acknowledged", Boolean, default=False),
)


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(metadata.create_all)


async def get_db():
    async with async_session() as session:
        yield session
