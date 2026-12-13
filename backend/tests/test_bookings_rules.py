"""Business rules enforced when booking: ticket count and event timing."""
import pytest
from sqlalchemy import func, select

from app.deps import get_now
from app.models import Booking, Event
from tests.factories import in_days, iso


def book_url(event_id):
    return f"/api/events/{event_id}/book"


def seats_left(db_session, event_id):
    event = db_session.get(Event, event_id)
    db_session.refresh(event)
    return event.seats_available


def booking_count(db_session):
    return db_session.scalar(select(func.count()).select_from(Booking))


class TestTicketCount:
    @pytest.mark.parametrize("tickets", [0, -1, 2.5, "2", True, None])
    def test_must_be_a_whole_number_of_at_least_one(self, client, user_headers, create_event, db_session, tickets):
        event = create_event(seats_available=10)

        response = client.post(book_url(event["id"]), json={"tickets": tickets}, headers=user_headers)

        assert response.status_code == 422
        assert response.json()["detail"] == "Tickets must be a whole number of at least 1"
        assert seats_left(db_session, event["id"]) == 10
        assert booking_count(db_session) == 0

    def test_is_required(self, client, user_headers, create_event):
        event = create_event()

        response = client.post(book_url(event["id"]), json={}, headers=user_headers)

        assert response.status_code == 422
        assert response.json()["detail"] == "tickets: Field required"

    def test_cannot_exceed_seats_available(self, client, user_headers, create_event, db_session):
        event = create_event(seats_available=5)

        response = client.post(book_url(event["id"]), json={"tickets": 6}, headers=user_headers)

        assert response.status_code == 400
        assert response.json()["detail"] == "Only 5 seats available"
        assert seats_left(db_session, event["id"]) == 5
        assert booking_count(db_session) == 0

    def test_may_take_exactly_the_remaining_seats(self, client, user_headers, create_event, db_session):
        event = create_event(seats_available=5)

        response = client.post(book_url(event["id"]), json={"tickets": 5}, headers=user_headers)

        assert response.status_code == 201
        assert seats_left(db_session, event["id"]) == 0

    def test_a_sold_out_event_cannot_be_booked(self, client, user_headers, create_event, db_session):
        event = create_event(seats_available=0)

        response = client.post(book_url(event["id"]), json={"tickets": 1}, headers=user_headers)

        assert response.status_code == 400
        assert response.json()["detail"] == "This event is sold out"
        assert seats_left(db_session, event["id"]) == 0


class TestEventTiming:
    def test_an_event_in_the_past_cannot_be_booked(self, client, user_headers, create_event, db_session):
        event = create_event(starts_at=iso(in_days(-1)), seats_available=10)

        response = client.post(book_url(event["id"]), json={"tickets": 1}, headers=user_headers)

        assert response.status_code == 400
        assert response.json()["detail"] == "This event has already started and can no longer be booked"
        assert seats_left(db_session, event["id"]) == 10
        assert booking_count(db_session) == 0

    def test_an_event_that_starts_right_now_cannot_be_booked(self, app, client, user_headers, create_event, db_session):
        event = create_event(starts_at=iso(in_days(1)))
        start = db_session.get(Event, event["id"]).starts_at
        app.dependency_overrides[get_now] = lambda: start

        response = client.post(book_url(event["id"]), json={"tickets": 1}, headers=user_headers)

        assert response.status_code == 400

    def test_timing_is_checked_before_ticket_count(self, client, user_headers, create_event):
        event = create_event(starts_at=iso(in_days(-1)), seats_available=0)

        response = client.post(book_url(event["id"]), json={"tickets": 1}, headers=user_headers)

        assert response.json()["detail"] == "This event has already started and can no longer be booked"
