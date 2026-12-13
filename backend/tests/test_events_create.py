"""Behaviour of POST /api/events (admin only)."""
from datetime import datetime

import pytest
from sqlalchemy import select

from app.models import Event

from tests.factories import bearer, event_payload

URL = "/api/events"


def test_admin_creates_an_event(client, admin_headers):
    payload = event_payload()

    response = client.post(URL, json=payload, headers=admin_headers)

    assert response.status_code == 201
    body = response.json()
    assert isinstance(body["id"], int)
    for field in ("code", "name", "venue", "category", "description", "price", "seats_available"):
        assert body[field] == payload[field]
    assert datetime.fromisoformat(body["starts_at"]) == datetime.fromisoformat(payload["starts_at"])


def test_requires_a_token(client):
    response = client.post(URL, json=event_payload())

    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"


def test_rejects_a_forged_token(client):
    response = client.post(URL, json=event_payload(), headers=bearer("not.a.jwt"))

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired token"


def test_regular_users_are_forbidden(client, user_headers):
    response = client.post(URL, json=event_payload(), headers=user_headers)

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin privileges required"


@pytest.mark.parametrize(
    "field, value",
    [
        ("price", -1),
        ("price", 10.555),
        ("seats_available", -5),
        ("seats_available", 2.5),
        ("category", "rave"),
        ("name", "   "),
        ("code", ""),
        ("starts_at", "next tuesday"),
    ],
)
def test_rejects_invalid_fields(client, admin_headers, field, value):
    response = client.post(URL, json=event_payload(**{field: value}), headers=admin_headers)

    assert response.status_code == 422


class TestUniqueEventCode:
    def test_rejects_a_code_that_already_exists(self, client, admin_headers, create_event):
        create_event(code="ROCK-2026")

        response = client.post(URL, json=event_payload(code="ROCK-2026", name="Copy"), headers=admin_headers)

        assert response.status_code == 409
        assert response.json()["detail"] == "Event code ROCK-2026 already exists"

    def test_codes_are_compared_case_and_whitespace_insensitively(self, client, admin_headers, create_event):
        create_event(code="ROCK-2026")

        response = client.post(URL, json=event_payload(code="  rock-2026 "), headers=admin_headers)

        assert response.status_code == 409

    def test_codes_are_stored_upper_case(self, create_event):
        assert create_event(code="jazz-01")["code"] == "JAZZ-01"

    def test_rejected_duplicate_is_not_stored(self, client, admin_headers, create_event, db_session):
        create_event(code="ROCK-2026")
        client.post(URL, json=event_payload(code="ROCK-2026", name="Copy"), headers=admin_headers)

        assert db_session.scalars(select(Event.name)).all() == ["Rock Night"]
