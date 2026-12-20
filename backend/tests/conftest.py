"""Pytest setup. Environment variables are set before the app is imported."""

import os
import tempfile
from collections.abc import Generator
from pathlib import Path

_fd, _db_path = tempfile.mkstemp(suffix=".sqlite")
os.close(_fd)
os.environ["DATABASE_URL"] = "sqlite:///" + Path(_db_path).as_posix()
os.environ["JWT_SECRET_KEY"] = "test-secret-key-for-mood-board"
os.environ["JWT_ALGORITHM"] = "HS256"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "60"
os.environ["FRONTEND_URL"] = "https://app.example.com"

import pytest
from fastapi.testclient import TestClient

import app.models  # noqa: F401
from app.database.base import Base
from app.database.session import engine
from app.main import app


@pytest.fixture(autouse=True)
def reset_database() -> Generator[None, None, None]:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    with TestClient(app) as test_client:
        yield test_client
