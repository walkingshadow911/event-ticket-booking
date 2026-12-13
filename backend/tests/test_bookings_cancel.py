"""Behaviour of POST /api/bookings/:id/cancel."""
from datetime import timedelta

import pytest

from app.deps import get_now
from app.models import Booking, Event


def cancel_url(booking_id):
    return f"/api/bookings/{booking_id}/cancel"


@pytest.fixture
def event(create_event):
    return create_event(seats_available=10)


@pytest.fixture
def owner(register_user):
    return register_user("owner@example.com")


@pytest.fixture
def booking(client, owner, event):
    response = client.post(f"/api/events/{event['id']}/book", json={"tickets": 3}, headers=owner)
    assert response.status_code == 201
    return response.json()


def seats_left(db_session, event_id):
    event = db_session.get(Event, event_id)
    db_session.refresh(event)
    return event.seats_available


def stored_status(db_session, booking_id):
    booking = db_session.get(Booking, booking_id)
    db_session.refresh(booking)
    return booking.status


def test_owner_cancels_and_seats_are_returned(client, owner, event, booking, db_session):
    assert seats_left(db_session, event["id"]) == 7

    response = client.post(cancel_url(booking["id"]), headers=owner)

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    assert response.json()["cancelled_at"] is not None
    assert seats_left(db_session, event["id"]) == 10


def test_cancelled_booking_still_appears_in_my_bookings(client, owner, booking):
    client.post(cancel_url(booking["id"]), headers=owner)

    mine = client.get("/api/bookings/me", headers=owner).json()

    assert [(b["id"], b["status"]) for b in mine] == [(booking["id"], "cancelled")]


def test_another_user_cannot_cancel(client, register_user, event, booking, db_session):
    stranger = register_user("stranger@example.com")

    response = client.post(cancel_url(booking["id"]), headers=stranger)

    assert response.status_code == 403
    assert response.json()["detail"] == "You can only cancel your own bookings"
    assert stored_status(db_session, booking["id"]) == "confirmed"
    assert seats_left(db_session, event["id"]) == 7


def test_even_an_admin_cannot_cancel_someone_elses_booking(client, admin_headers, booking, db_session):
    response = client.post(cancel_url(booking["id"]), headers=admin_headers)

    assert response.status_code == 403
    assert stored_status(db_session, booking["id"]) == "confirmed"


def test_cannot_cancel_once_the_event_has_started(app, client, owner, event, booking, db_session):
    start = db_session.get(Event, event["id"]).starts_at
    app.dependency_overrides[get_now] = lambda: start + timedelta(minutes=1)

    response = client.post(cancel_url(booking["id"]), headers=owner)

    assert response.status_code == 400
    assert response.json()["detail"] == "Bookings can only be cancelled before the event starts"
    assert stored_status(db_session, booking["id"]) == "confirmed"
    assert seats_left(db_session, event["id"]) == 7


def test_cannot_cancel_at_the_exact_start_time(app, client, owner, event, booking, db_session):
    start = db_session.get(Event, event["id"]).starts_at
    app.dependency_overrides[get_now] = lambda: start

    assert client.post(cancel_url(booking["id"]), headers=owner).status_code == 400


def test_cannot_cancel_twice_and_seats_are_returned_only_once(client, owner, event, booking, db_session):
    client.post(cancel_url(booking["id"]), headers=owner)

    response = client.post(cancel_url(booking["id"]), headers=owner)

    assert response.status_code == 409
    assert response.json()["detail"] == "Booking is already cancelled"
    assert seats_left(db_session, event["id"]) == 10


def test_unknown_booking_is_404(client, owner):
    response = client.post(cancel_url(999), headers=owner)

    assert response.status_code == 404
    assert response.json()["detail"] == "Booking 999 not found"


def test_requires_a_token(client, booking):
    assert client.post(cancel_url(booking["id"])).status_code == 401
