"""Behaviour of the admin seeding script (scripts/seed_admin.py)."""
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.main import create_app
from app.models import User
from app.security import decode_access_token
from scripts.seed_admin import main, seed_admin


def login(client, email, password):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_creates_an_admin_whose_token_carries_the_admin_role(client, db_session):
    seed_admin(db_session, email="admin@example.com", password="Admin@12345", name="Admin")

    response = login(client, "admin@example.com", "Admin@12345")

    assert response.status_code == 200
    assert response.json()["user"]["role"] == "admin"
    assert decode_access_token(response.json()["access_token"])["role"] == "admin"


def test_is_idempotent_and_promotes_an_existing_user(client, db_session):
    client.post(
        "/api/auth/register",
        json={"name": "Old", "email": "admin@example.com", "password": "whatever1"},
    )

    seed_admin(db_session, email="admin@example.com", password="Admin@12345", name="Admin")
    seed_admin(db_session, email="admin@example.com", password="Admin@12345", name="Admin")

    users = db_session.scalars(select(User).where(User.email == "admin@example.com")).all()
    assert len(users) == 1
    assert users[0].role == "admin"
    assert login(client, "admin@example.com", "Admin@12345").status_code == 200


def test_main_reads_credentials_from_the_environment(tmp_path, monkeypatch):
    database_url = f"sqlite:///{tmp_path / 'seed.db'}"
    monkeypatch.setenv("ADMIN_EMAIL", "boss@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "Boss@12345")

    main(database_url=database_url)

    with TestClient(create_app(database_url=database_url)) as client:
        response = login(client, "boss@example.com", "Boss@12345")
    assert response.status_code == 200
    assert response.json()["user"]["role"] == "admin"
