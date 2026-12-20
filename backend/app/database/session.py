"""Database engine and session factory.

Supports Supabase PostgreSQL (including the postgres:// URL form) and local
development databases such as PostgreSQL or SQLite.
"""

from collections.abc import Generator

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.core.config import settings

_database_url = settings.database_url
_engine_kwargs: dict = {"pool_pre_ping": True}

if _database_url.startswith("sqlite"):
    _engine_kwargs["connect_args"] = {"check_same_thread": False}
elif ":6543/" in _database_url or "pooler.supabase.com" in _database_url:
    # Supabase's transaction pooler does not keep server-side sessions.
    _engine_kwargs["poolclass"] = NullPool

engine = create_engine(_database_url, **_engine_kwargs)


@event.listens_for(engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
    if engine.dialect.name == "sqlite":
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
