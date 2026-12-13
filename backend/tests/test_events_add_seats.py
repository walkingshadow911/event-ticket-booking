"""Behaviour of POST /api/events/:id/add-seats (admin only)."""
import pytest

from app.models import Event


def url(event_id):
    return f"/api/events/{event_id}/add-seats"


def test_admin_adds_seats_to_an_event(client, admin_headers, create_event):
    event = create_event(seats_available=100)

    response = client.post(url(event["id"]), json={"seats": 50}, headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["seats_available"] == 150


@pytest.mark.parametrize("seats", [0, -5, 2.5, "10", True, None])
def test_rejects_anything_but_a_positive_whole_number(client, admin_headers, create_event, db_session, seats):
    event = create_event(seats_available=100)

    response = client.post(url(event["id"]), json={"seats": seats}, headers=admin_headers)

    assert response.status_code == 422
    assert db_session.get(Event, event["id"]).seats_available == 100


def test_unknown_event_is_404(client, admin_headers):
    assert client.post(url(999), json={"seats": 5}, headers=admin_headers).status_code == 404


def test_regular_users_are_forbidden(client, user_headers, create_event):
    event = create_event()

    assert client.post(url(event["id"]), json={"seats": 5}, headers=user_headers).status_code == 403
