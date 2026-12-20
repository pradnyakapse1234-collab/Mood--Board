"""Environment settings for the Mood Board API."""

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")


def _required(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


def normalize_database_url(url: str) -> str:
    """Accept postgres:// URLs from Supabase and the SQLAlchemy postgresql:// form."""
    if url.startswith("postgres://"):
        return "postgresql://" + url[len("postgres://") :]
    return url


@dataclass(frozen=True)
class Settings:
    database_url: str
    jwt_secret_key: str
    jwt_algorithm: str
    access_token_expire_minutes: int
    frontend_url: str

    @property
    def cors_origins(self) -> list[str]:
        origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
        if self.frontend_url and self.frontend_url not in origins:
            origins.append(self.frontend_url)
        return origins


def load_settings() -> Settings:
    database_url = normalize_database_url(_required("DATABASE_URL"))
    jwt_secret_key = _required("JWT_SECRET_KEY")
    jwt_algorithm = os.getenv("JWT_ALGORITHM", "HS256").strip() or "HS256"
    if jwt_algorithm.lower() == "none":
        raise RuntimeError("JWT_ALGORITHM must not be 'none'")

    minutes_raw = os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60").strip() or "60"
    try:
        access_token_expire_minutes = int(minutes_raw)
    except ValueError as exc:
        raise RuntimeError("ACCESS_TOKEN_EXPIRE_MINUTES must be an integer") from exc
    if access_token_expire_minutes <= 0:
        raise RuntimeError("ACCESS_TOKEN_EXPIRE_MINUTES must be a positive integer")

    frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
    return Settings(
        database_url=database_url,
        jwt_secret_key=jwt_secret_key,
        jwt_algorithm=jwt_algorithm,
        access_token_expire_minutes=access_token_expire_minutes,
        frontend_url=frontend_url,
    )


settings = load_settings()
