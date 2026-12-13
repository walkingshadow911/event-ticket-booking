"""Edge cases of bearer-token authentication on protected endpoints."""
from datetime import timedelta

import jwt

from app.config import settings
from app.clock import utcnow
from app.models import User
from tests.factories import bearer

PROTECTED = "/api/events"


def make_token(**claims):
    return jwt.encode(claims, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def test_rejects_an_expired_token(client, register_user, db_session):
    register_user()
    user = db_session.query(User).one()
    token = make_token(sub=str(user.id), role="user", exp=utcnow() - timedelta(minutes=1))

    response = client.get(PROTECTED, headers=bearer(token))

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired token"


def test_rejects_a_token_signed_with_another_secret(client):
    token = jwt.encode({"sub": "1", "role": "admin"}, "x" * 40, algorithm="HS256")

    assert client.get(PROTECTED, headers=bearer(token)).status_code == 401


def test_rejects_a_token_without_a_role_claim(client):
    assert client.get(PROTECTED, headers=bearer(make_token(sub="1"))).status_code == 401


def test_rejects_a_token_for_a_user_that_no_longer_exists(client):
    token = make_token(sub="424242", role="user", exp=utcnow() + timedelta(minutes=5))

    assert client.get(PROTECTED, headers=bearer(token)).status_code == 401
