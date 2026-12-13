"""Service-level guards that the HTTP schema normally shields."""
import pytest

from app.errors import DomainError
from app.models import Event
from app.services.bookings import book_tickets
from tests.factories import in_days


@pytest.mark.parametrize("tickets", [0, -3])
def test_book_tickets_rejects_non_positive_counts_even_without_the_schema(db_session, tickets):
    event = Event(code="X", name="X", venue="V", category="other", description="",
                  starts_at=in_days(3), price=10, seats_available=5)
    db_session.add(event)
    db_session.commit()

    with pytest.raises(DomainError, match="whole number of at least 1"):
        book_tickets(db_session, user_id=1, event_id=event.id, tickets=tickets, now=in_days(0))

    db_session.refresh(event)
    assert event.seats_available == 5
