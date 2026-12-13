"""Behaviour of POST /api/events/:id/book."""
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.models import Booking, Event


def book_url(event_id):
    return f"/api/events/{event_id}/book"


def test_booking_reduces_seats_and_returns_a_confirmed_booking(client, user_headers, create_event, db_session):
    event = create_event(price=49.5, seats_available=100)

    response = client.post(book_url(event["id"]), json={"tickets": 2}, headers=user_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["tickets"] == 2
    assert body["total_price"] == 99.0
    assert body["status"] == "confirmed"
    assert body["event"]["id"] == event["id"]
    assert body["event"]["name"] == event["name"]
    booked_at = datetime.fromisoformat(body["booked_at"])
    assert abs(datetime.now(timezone.utc) - booked_at) < timedelta(minutes=1)
    assert db_session.get(Event, event["id"]).seats_available == 98


def test_booking_is_stored_against_the_user_and_event(client, user_headers, create_event, db_session):
    event = create_event()

    booking_id = client.post(book_url(event["id"]), json={"tickets": 3}, headers=user_headers).json()["id"]

    stored = db_session.get(Booking, booking_id)
    assert stored.event_id == event["id"]
    assert stored.user.email == "user@example.com"
    assert stored.tickets == 3
    assert stored.status == "confirmed"


def test_total_is_exact_for_decimal_prices(client, user_headers, create_event):
    event = create_event(price=10.10)

    body = client.post(book_url(event["id"]), json={"tickets": 3}, headers=user_headers).json()

    assert body["total_price"] == 30.30


def test_total_keeps_the_price_at_booking_time(client, user_headers, admin_headers, create_event, db_session):
    event = create_event(price=49.5)
    booking_id = client.post(book_url(event["id"]), json={"tickets": 2}, headers=user_headers).json()["id"]

    client.put(f"/api/events/{event['id']}", json={"price": 80}, headers=admin_headers)

    stored = db_session.get(Booking, booking_id)
    db_session.refresh(stored)
    assert stored.total_price == Decimal("99.00")


def test_requires_a_token(client, create_event):
    event = create_event()

    assert client.post(book_url(event["id"]), json={"tickets": 1}).status_code == 401


def test_unknown_event_is_404(client, user_headers):
    response = client.post(book_url(999), json={"tickets": 1}, headers=user_headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "Event 999 not found"
