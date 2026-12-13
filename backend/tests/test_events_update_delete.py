"""Behaviour of PUT /api/events/:id and DELETE /api/events/:id (admin only)."""
from datetime import datetime

from sqlalchemy import select

from app.models import Event
from tests.factories import in_days, iso


def url(event_id):
    return f"/api/events/{event_id}"


class TestUpdateEvent:
    def test_admin_updates_event_details(self, client, admin_headers, create_event):
        event = create_event()
        new_start = iso(in_days(45))

        response = client.put(
            url(event["id"]),
            json={"name": "Rock Night II", "venue": "Mumbai Dome", "price": 75, "starts_at": new_start},
            headers=admin_headers,
        )

        assert response.status_code == 200
        body = response.json()
        assert body["name"] == "Rock Night II"
        assert body["venue"] == "Mumbai Dome"
        assert body["price"] == 75
        assert datetime.fromisoformat(body["starts_at"]) == datetime.fromisoformat(new_start)

    def test_fields_not_sent_are_left_unchanged(self, client, admin_headers, create_event):
        event = create_event()

        body = client.put(url(event["id"]), json={"name": "Renamed"}, headers=admin_headers).json()

        assert body["code"] == event["code"]
        assert body["seats_available"] == event["seats_available"]
        assert body["price"] == event["price"]

    def test_rejects_a_code_used_by_another_event(self, client, admin_headers, create_event, db_session):
        create_event(code="TAKEN")
        event = create_event(code="MINE")

        response = client.put(url(event["id"]), json={"code": "taken"}, headers=admin_headers)

        assert response.status_code == 409
        assert response.json()["detail"] == "Event code TAKEN already exists"
        assert db_session.get(Event, event["id"]).code == "MINE"

    def test_keeping_its_own_code_is_allowed(self, client, admin_headers, create_event):
        event = create_event(code="MINE")

        response = client.put(url(event["id"]), json={"code": "mine", "name": "Same"}, headers=admin_headers)

        assert response.status_code == 200
        assert response.json()["code"] == "MINE"

    def test_unknown_event_is_404(self, client, admin_headers):
        response = client.put(url(999), json={"name": "Nope"}, headers=admin_headers)

        assert response.status_code == 404
        assert response.json()["detail"] == "Event 999 not found"

    def test_rejects_invalid_values(self, client, admin_headers, create_event):
        event = create_event()

        response = client.put(url(event["id"]), json={"price": -10}, headers=admin_headers)

        assert response.status_code == 422

    def test_regular_users_are_forbidden(self, client, user_headers, create_event):
        event = create_event()

        assert client.put(url(event["id"]), json={"name": "X"}, headers=user_headers).status_code == 403


class TestDeleteEvent:
    def test_admin_deletes_an_event(self, client, admin_headers, create_event, db_session):
        event = create_event()

        response = client.delete(url(event["id"]), headers=admin_headers)

        assert response.status_code == 204
        assert db_session.scalars(select(Event)).all() == []

    def test_unknown_event_is_404(self, client, admin_headers):
        assert client.delete(url(999), headers=admin_headers).status_code == 404

    def test_regular_users_are_forbidden(self, client, user_headers, create_event, db_session):
        event = create_event()

        assert client.delete(url(event["id"]), headers=user_headers).status_code == 403
        assert db_session.get(Event, event["id"]) is not None


def test_category_can_be_changed(client, admin_headers, create_event):
    event = create_event(category="concert")

    response = client.put(url(event["id"]), json={"category": "theatre"}, headers=admin_headers)

    assert response.json()["category"] == "theatre"


def test_deleting_an_event_removes_its_bookings(client, admin_headers, user_headers, create_event, db_session):
    event = create_event()
    client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers)

    client.delete(url(event["id"]), headers=admin_headers)

    assert client.get("/api/bookings/me", headers=user_headers).json() == []
