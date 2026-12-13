"""Behaviour of GET /api/events (upcoming events, any logged-in user)."""
from tests.factories import in_days, iso

URL = "/api/events"


def test_requires_a_token(client):
    assert client.get(URL).status_code == 401


def test_lists_only_upcoming_events_soonest_first(client, user_headers, create_event):
    create_event(code="LATER", name="Later", starts_at=iso(in_days(10)))
    create_event(code="PAST", name="Already Happened", starts_at=iso(in_days(-1)))
    create_event(code="SOON", name="Soon", starts_at=iso(in_days(2)))

    response = client.get(URL, headers=user_headers)

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == ["SOON", "LATER"]


def test_returns_an_empty_list_when_nothing_is_scheduled(client, user_headers):
    assert client.get(URL, headers=user_headers).json() == []
