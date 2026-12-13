"""Shared fixtures: every test gets a fresh app backed by its own SQLite file."""
import os

os.environ.setdefault("BCRYPT_ROUNDS", "4")  # must be set before app.config is imported

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import create_app  # noqa: E402


@pytest.fixture
def app(tmp_path):
    return create_app(database_url=f"sqlite:///{tmp_path / 'test.db'}")


@pytest.fixture
def client(app):
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def db_session(app):
    session = app.state.session_factory()
    yield session
    session.close()


# --- auth helpers -----------------------------------------------------------
from tests.factories import bearer, event_payload  # noqa: E402
from scripts.seed_admin import seed_admin  # noqa: E402

ADMIN_EMAIL, ADMIN_PASSWORD = "admin@example.com", "Admin@12345"


@pytest.fixture
def admin_headers(client, db_session):
    seed_admin(db_session, email=ADMIN_EMAIL, password=ADMIN_PASSWORD)
    response = client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    return bearer(response.json()["access_token"])


@pytest.fixture
def register_user(client):
    """Register a user and return their Authorization headers."""

    def _register(email="user@example.com", password="secret123", name="Test User"):
        response = client.post(
            "/api/auth/register", json={"name": name, "email": email, "password": password}
        )
        assert response.status_code == 201, response.text
        return bearer(response.json()["access_token"])

    return _register


@pytest.fixture
def user_headers(register_user):
    return register_user()


@pytest.fixture
def create_event(client, admin_headers):
    """Create an event through the API as admin and return its JSON."""

    def _create(**overrides):
        response = client.post("/api/events", json=event_payload(**overrides), headers=admin_headers)
        assert response.status_code == 201, response.text
        return response.json()

    return _create
