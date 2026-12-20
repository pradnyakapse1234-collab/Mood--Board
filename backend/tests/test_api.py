"""API tests for auth, boards, pins, search, and errors."""

import json
import os
import subprocess
import sys
from datetime import timedelta
from pathlib import Path

import httpx
import pytest
from fastapi import HTTPException
from sqlalchemy import func, select

from app.core.security import create_access_token
from app.database.session import SessionLocal
from app.models.pin import Pin
from app.models.user import User
from app.services.artwork import fetch_artic_search, normalize_search_response

BACKEND_DIR = Path(__file__).resolve().parents[1]
PIN_BODY = {
    "artwork_id": 123,
    "title": "Artwork Title",
    "artist": "Artist Name",
    "image_url": "https://www.artic.edu/iiif/2/IMAGE_ID/full/843,/0/default.jpg",
}


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register(client, email="user@example.com", password="Password123") -> dict:
    response = client.post("/auth/register", json={"email": email, "password": password})
    assert response.status_code == 201, response.text
    return response.json()


def test_health_root_and_docs(client):
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json() == {"status": "healthy"}

    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["message"] == "Mood Board API is running"

    docs = client.get("/docs")
    assert docs.status_code == 200
    assert "swagger" in docs.text.lower()

    spec = client.get("/openapi.json")
    assert spec.status_code == 200
    paths = spec.json()["paths"]
    for path in (
        "/auth/register",
        "/auth/login",
        "/auth/me",
        "/boards",
        "/boards/{board_id}",
        "/boards/{board_id}/pins",
        "/pins/{pin_id}",
        "/search",
        "/health",
    ):
        assert path in paths


def test_cors_allows_dev_and_frontend_url(client):
    dev = client.get("/health", headers={"Origin": "http://localhost:5173"})
    assert dev.headers["access-control-allow-origin"] == "http://localhost:5173"

    production = client.get("/health", headers={"Origin": "https://app.example.com"})
    assert production.headers["access-control-allow-origin"] == "https://app.example.com"

    blocked = client.get("/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in blocked.headers


def test_register_login_and_me(client):
    created = register(client, email="User@Example.com")
    assert created["token_type"] == "bearer"
    assert created["user"] == {"id": created["user"]["id"], "email": "user@example.com"}
    assert "password" not in created["access_token"]
    assert "password_hash" not in created

    db = SessionLocal()
    try:
        stored = db.scalar(select(User).where(User.email == "user@example.com"))
        assert stored is not None
        assert stored.password_hash != "Password123"
        assert stored.password_hash.startswith("$2")
    finally:
        db.close()

    me = client.get("/auth/me", headers=auth_header(created["access_token"]))
    assert me.status_code == 200
    assert me.json()["email"] == "user@example.com"

    logged_in = client.post(
        "/auth/login",
        json={"email": "user@example.com", "password": "Password123"},
    )
    assert logged_in.status_code == 200
    assert logged_in.json()["user"]["email"] == "user@example.com"

    duplicate = client.post(
        "/auth/register",
        json={"email": "user@example.com", "password": "Password123"},
    )
    assert duplicate.status_code == 400
    assert duplicate.json()["detail"] == "An account with this email already exists"

    unknown = client.post(
        "/auth/login",
        json={"email": "missing@example.com", "password": "Password123"},
    )
    wrong = client.post(
        "/auth/login",
        json={"email": "user@example.com", "password": "wrong-password"},
    )
    assert unknown.status_code == 401
    assert wrong.status_code == 401
    assert unknown.json()["detail"] == wrong.json()["detail"] == "Invalid email or password"

    missing = client.get("/auth/me")
    assert missing.status_code == 401
    assert missing.json()["detail"] == "Not authenticated"

    invalid = client.get("/auth/me", headers=auth_header("not-a-token"))
    assert invalid.status_code == 401

    expired = create_access_token(created["user"]["id"], expires_delta=timedelta(minutes=-1))
    rejected = client.get("/auth/me", headers=auth_header(expired))
    assert rejected.status_code == 401

    short_password = client.post(
        "/auth/register",
        json={"email": "short@example.com", "password": "short"},
    )
    assert short_password.status_code == 422
    assert isinstance(short_password.json()["detail"], str)


def test_board_crud_and_ownership(client):
    owner = register(client)
    other = register(client, email="other@example.com")
    headers = auth_header(owner["access_token"])
    other_headers = auth_header(other["access_token"])

    unauthenticated = client.get("/boards")
    assert unauthenticated.status_code == 401

    created = client.post(
        "/boards",
        headers=headers,
        json={"title": "  Summer Inspiration  ", "description": "  Summer art collection  "},
    )
    assert created.status_code == 201
    board = created.json()
    assert board["title"] == "Summer Inspiration"
    assert board["description"] == "Summer art collection"
    assert board["pin_count"] == 0
    assert board["created_at"].endswith("Z")
    board_id = board["id"]

    listed = client.get("/boards", headers=headers)
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [board_id]

    hidden = client.get("/boards", headers=other_headers)
    assert hidden.json() == []

    detail = client.get(f"/boards/{board_id}", headers=headers)
    assert detail.status_code == 200
    assert detail.json()["pins"] == []
    assert "pin_count" not in detail.json()

    forbidden = client.get(f"/boards/{board_id}", headers=other_headers)
    assert forbidden.status_code == 403

    forbidden_delete = client.delete(f"/boards/{board_id}", headers=other_headers)
    assert forbidden_delete.status_code == 403

    missing = client.get("/boards/9999", headers=headers)
    assert missing.status_code == 404

    updated = client.put(
        f"/boards/{board_id}",
        headers=headers,
        json={"title": "Updated title", "description": "Updated description"},
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Updated title"
    assert updated.json()["description"] == "Updated description"

    other_update = client.put(
        f"/boards/{board_id}",
        headers=other_headers,
        json={"title": "Hijack", "description": "No"},
    )
    assert other_update.status_code == 403

    blank = client.post("/boards", headers=headers, json={"title": "   "})
    assert blank.status_code == 422
    assert isinstance(blank.json()["detail"], str)


def test_pins_notes_duplicates_and_cascade(client):
    owner = register(client)
    other = register(client, email="other@example.com")
    headers = auth_header(owner["access_token"])
    other_headers = auth_header(other["access_token"])

    board_id = client.post(
        "/boards",
        headers=headers,
        json={"title": "Board", "description": None},
    ).json()["id"]

    created = client.post(f"/boards/{board_id}/pins", headers=headers, json=PIN_BODY)
    assert created.status_code == 201
    pin = created.json()
    assert pin["artwork_id"] == 123
    assert pin["note"] is None
    assert pin["created_at"].endswith("Z")
    pin_id = pin["id"]

    duplicate = client.post(f"/boards/{board_id}/pins", headers=headers, json=PIN_BODY)
    assert duplicate.status_code == 400
    assert duplicate.json()["detail"] == "This artwork is already pinned to the board"

    other_board_id = client.post("/boards", headers=headers, json={"title": "Second board"}).json()["id"]
    same_artwork = client.post(f"/boards/{other_board_id}/pins", headers=headers, json=PIN_BODY)
    assert same_artwork.status_code == 201

    forbidden_create = client.post(
        f"/boards/{board_id}/pins",
        headers=other_headers,
        json={**PIN_BODY, "artwork_id": 456},
    )
    assert forbidden_create.status_code == 403

    noted = client.patch(f"/pins/{pin_id}", headers=headers, json={"note": "  My inspiration  "})
    assert noted.status_code == 200
    assert noted.json()["note"] == "My inspiration"

    forbidden_note = client.patch(
        f"/pins/{pin_id}",
        headers=other_headers,
        json={"note": "nope"},
    )
    assert forbidden_note.status_code == 403

    cleared = client.patch(f"/pins/{pin_id}", headers=headers, json={"note": "   "})
    assert cleared.status_code == 200
    assert cleared.json()["note"] is None

    detail = client.get(f"/boards/{board_id}", headers=headers)
    assert detail.json()["pins"][0]["id"] == pin_id
    listed = client.get("/boards", headers=headers)
    assert listed.json()[0]["pin_count"] == 1

    missing_pin = client.delete("/pins/9999", headers=headers)
    assert missing_pin.status_code == 404

    removed = client.delete(f"/pins/{pin_id}", headers=headers)
    assert removed.status_code == 204
    assert removed.content == b""

    second = client.post(
        f"/boards/{board_id}/pins",
        headers=headers,
        json={**PIN_BODY, "artwork_id": 456, "title": "Second"},
    )
    assert second.status_code == 201

    deleted_board = client.delete(f"/boards/{board_id}", headers=headers)
    assert deleted_board.status_code == 204
    deleted_other = client.delete(f"/boards/{other_board_id}", headers=headers)
    assert deleted_other.status_code == 204

    db = SessionLocal()
    try:
        remaining = db.scalar(select(func.count()).select_from(Pin))
    finally:
        db.close()
    assert remaining == 0

    gone = client.get(f"/boards/{board_id}", headers=headers)
    assert gone.status_code == 404

    other_delete = client.delete(f"/pins/{second.json()['id']}", headers=other_headers)
    assert other_delete.status_code == 404


def test_search_normalizes_captured_artic_payload():
    payload = json.loads((BACKEND_DIR / "tests" / "fixtures" / "artic_search_cats.json").read_text(encoding="utf-8"))
    result = normalize_search_response(payload, page=1, limit=2)
    assert result["total"] == 133668
    assert result["total_pages"] == 66834
    assert result["page"] == 1
    assert result["limit"] == 2
    assert [item["artwork_id"] for item in result["results"]] == [656, 45259]
    assert result["results"][0]["title"] == "Lion (One of a Pair, South Pedestal)"
    assert result["results"][0]["image_url"] == (
        "https://www.artic.edu/iiif/2/d7276e4b-805c-4580-f53e-06b272cbfccf/full/843,/0/default.jpg"
    )
    assert "Edward Kemeys" in result["results"][0]["artist"]
    assert result["results"][0]["image_placeholder"] is None
    assert result["results"][1]["title"] == "Nude with Cats"
    assert result["results"][1]["image_placeholder"] is None


def test_fetch_artic_search_requests_thumbnail_field(monkeypatch):
    captured = {}

    class DummyResponse:
        status_code = 200

        def json(self):
            return {"pagination": {"total": 0, "total_pages": 0}, "data": []}

    def fake_get(url, params=None, headers=None, timeout=None):
        captured["url"] = url
        captured["params"] = params
        captured["headers"] = headers
        captured["timeout"] = timeout
        return DummyResponse()

    monkeypatch.setattr("app.services.artwork.httpx.get", fake_get)
    fetch_artic_search("cats", page=1, limit=12)
    assert captured["params"]["fields"] == "id,title,artist_display,image_id,thumbnail"


def test_search_normalizes_upstream_payload():
    payload = {
        "pagination": {"total": 50, "total_pages": 5, "current_page": 1, "limit": 12},
        "data": [
            {
                "id": 123,
                "title": " Artwork Title ",
                "artist_display": " Artist Name ",
                "image_id": "IMAGE_ID",
                "thumbnail": {"lqip": "  data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==  "},
            },
            {"id": 124, "title": "No image", "artist_display": "Someone", "image_id": None},
            {"id": "bad", "title": "Skipped", "image_id": "abc"},
            {"id": 125, "title": "", "artist_display": "", "image_id": "EMPTY_TITLE"},
            {"id": 126, "title": "Null thumbnail", "image_id": "NULL_THUMB", "thumbnail": None},
            {"id": 127, "title": "Bad thumbnail", "image_id": "BAD_THUMB", "thumbnail": "not-a-dict"},
            {"id": 128, "title": "Blank lqip", "image_id": "BLANK_LQIP", "thumbnail": {"lqip": "   "}},
            {"id": 129, "title": "Non-string lqip", "image_id": "NON_STR_LQIP", "thumbnail": {"lqip": 42}},
        ],
    }
    result = normalize_search_response(payload, page=2, limit=12)
    assert result["page"] == 2
    assert result["limit"] == 12
    assert result["total"] == 50
    assert result["total_pages"] == 5
    assert result["results"] == [
        {
            "artwork_id": 123,
            "title": "Artwork Title",
            "artist": "Artist Name",
            "image_url": "https://www.artic.edu/iiif/2/IMAGE_ID/full/843,/0/default.jpg",
            "image_placeholder": "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
        },
        {
            "artwork_id": 125,
            "title": "Untitled",
            "artist": None,
            "image_url": "https://www.artic.edu/iiif/2/EMPTY_TITLE/full/843,/0/default.jpg",
            "image_placeholder": None,
        },
        {
            "artwork_id": 126,
            "title": "Null thumbnail",
            "artist": None,
            "image_url": "https://www.artic.edu/iiif/2/NULL_THUMB/full/843,/0/default.jpg",
            "image_placeholder": None,
        },
        {
            "artwork_id": 127,
            "title": "Bad thumbnail",
            "artist": None,
            "image_url": "https://www.artic.edu/iiif/2/BAD_THUMB/full/843,/0/default.jpg",
            "image_placeholder": None,
        },
        {
            "artwork_id": 128,
            "title": "Blank lqip",
            "artist": None,
            "image_url": "https://www.artic.edu/iiif/2/BLANK_LQIP/full/843,/0/default.jpg",
            "image_placeholder": None,
        },
        {
            "artwork_id": 129,
            "title": "Non-string lqip",
            "artist": None,
            "image_url": "https://www.artic.edu/iiif/2/NON_STR_LQIP/full/843,/0/default.jpg",
            "image_placeholder": None,
        },
    ]

    try:
        normalize_search_response({"data": []}, page=1, limit=12)
        raised = False
    except HTTPException as exc:
        raised = True
        assert exc.status_code == 502
    assert raised


def test_search_route_auth_validation_and_upstream_failure(client, monkeypatch):
    owner = register(client)
    headers = auth_header(owner["access_token"])

    unauthenticated = client.get("/search", params={"q": "cats"})
    assert unauthenticated.status_code == 401

    missing_query = client.get("/search", headers=headers)
    assert missing_query.status_code == 422
    assert isinstance(missing_query.json()["detail"], str)

    too_many = client.get("/search", headers=headers, params={"q": "cats", "limit": 31})
    assert too_many.status_code == 422

    blank = client.get("/search", headers=headers, params={"q": "   "})
    assert blank.status_code == 422

    def fake_search(query: str, page: int, limit: int) -> dict:
        assert query == "cats"
        return {
            "results": [
                {
                    "artwork_id": 123,
                    "title": "Artwork Title",
                    "artist": "Artist Name",
                    "image_url": "https://www.artic.edu/iiif/2/IMAGE_ID/full/843,/0/default.jpg",
                    "image_placeholder": "data:image/gif;base64,R0lGODlh",
                },
                {
                    "artwork_id": 456,
                    "title": "Without Placeholder",
                    "artist": None,
                    "image_url": "https://www.artic.edu/iiif/2/OTHER_ID/full/843,/0/default.jpg",
                },
            ],
            "page": page,
            "limit": limit,
            "total": 100,
            "total_pages": 9,
        }

    monkeypatch.setattr("app.routes.search.search_artworks", fake_search)
    found = client.get("/search", headers=headers, params={"q": " cats ", "page": 1, "limit": 12})
    assert found.status_code == 200
    body = found.json()
    assert body["total"] == 100
    assert body["total_pages"] == 9
    assert body["results"][0]["artwork_id"] == 123
    assert body["results"][0]["image_placeholder"] == "data:image/gif;base64,R0lGODlh"
    assert body["results"][1]["image_placeholder"] is None

    def unavailable(query: str, page: int, limit: int) -> dict:
        raise HTTPException(status_code=502, detail="Artwork search is temporarily unavailable")

    monkeypatch.setattr("app.routes.search.search_artworks", unavailable)
    failed = client.get("/search", headers=headers, params={"q": "cats"})
    assert failed.status_code == 502
    assert failed.json()["detail"] == "Artwork search is temporarily unavailable"

    def network_error(*_args, **_kwargs):
        raise httpx.ConnectError("connection refused")

    monkeypatch.setattr("app.services.artwork.httpx.get", network_error)
    monkeypatch.setattr("app.routes.search.search_artworks", __import__("app.services.artwork", fromlist=["search_artworks"]).search_artworks)
    upstream = client.get("/search", headers=headers, params={"q": "cats"})
    assert upstream.status_code == 502


def test_live_artic_search(client):
    owner = register(client)
    response = client.get(
        "/search",
        headers=auth_header(owner["access_token"]),
        params={"q": "cats", "page": 1, "limit": 5},
    )
    if response.status_code == 502:
        pytest.skip("Art Institute API blocked this network; captured-payload test covers normalization")
    assert response.status_code == 200, response.text
    body = response.json()
    assert isinstance(body["total"], int)
    assert isinstance(body["total_pages"], int)
    assert body["page"] == 1
    assert body["limit"] == 5
    assert body["total"] >= 1
    assert body["results"]
    for item in body["results"]:
        assert isinstance(item["artwork_id"], int)
        assert item["title"]
        assert item["image_url"].startswith("https://www.artic.edu/iiif/2/")
        assert "/full/843,/0/default.jpg" in item["image_url"]
        assert item["image_placeholder"] is None or isinstance(item["image_placeholder"], str)


def test_model_constraints():
    foreign_keys = list(Pin.__table__.foreign_keys)
    assert len(foreign_keys) == 1
    assert foreign_keys[0].ondelete == "CASCADE"
    assert any(constraint.name == "uq_pins_board_artwork" for constraint in Pin.__table__.constraints)


def test_alembic_upgrade_and_downgrade(tmp_path):
    database_path = tmp_path / "migrated.db"
    env = os.environ.copy()
    env["DATABASE_URL"] = "sqlite:///" + database_path.as_posix()
    env["JWT_SECRET_KEY"] = "migration-test-secret"
    env["JWT_ALGORITHM"] = "HS256"
    env["ACCESS_TOKEN_EXPIRE_MINUTES"] = "60"
    env["FRONTEND_URL"] = "http://localhost:5173"

    upgrade = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    assert upgrade.returncode == 0, upgrade.stderr

    from sqlalchemy import create_engine, event, inspect, text

    engine = create_engine(env["DATABASE_URL"])

    @event.listens_for(engine, "connect")
    def _enable_foreign_keys(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    assert set(inspect(engine).get_table_names()) == {"alembic_version", "boards", "pins", "users"}

    with engine.begin() as connection:
        connection.execute(
            text("INSERT INTO users (email, password_hash) VALUES ('a@example.com', 'hash')")
        )
        user_id = connection.execute(text("SELECT id FROM users")).scalar_one()
        connection.execute(
            text("INSERT INTO boards (user_id, title) VALUES (:user_id, 'Board')"),
            {"user_id": user_id},
        )
        board_id = connection.execute(text("SELECT id FROM boards")).scalar_one()
        connection.execute(
            text(
                "INSERT INTO pins (board_id, artwork_id, title, image_url) "
                "VALUES (:board_id, 10, 'Title', 'https://example.com/a.jpg')"
            ),
            {"board_id": board_id},
        )

    duplicate_blocked = False
    try:
        with engine.begin() as connection:
            connection.execute(
                text(
                    "INSERT INTO pins (board_id, artwork_id, title, image_url) "
                    "VALUES (:board_id, 10, 'Again', 'https://example.com/b.jpg')"
                ),
                {"board_id": board_id},
            )
    except Exception:
        duplicate_blocked = True
    assert duplicate_blocked

    with engine.begin() as connection:
        connection.execute(text("DELETE FROM boards WHERE id = :board_id"), {"board_id": board_id})
        remaining = connection.execute(text("SELECT COUNT(*) FROM pins")).scalar_one()
    assert remaining == 0

    downgrade = subprocess.run(
        [sys.executable, "-m", "alembic", "downgrade", "base"],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    assert downgrade.returncode == 0, downgrade.stderr
    assert inspect(engine).get_table_names() == ["alembic_version"]
