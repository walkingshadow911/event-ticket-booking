"""Booking rules: reserving seats and cancelling."""
from datetime import datetime

from sqlalchemy import update
from sqlalchemy.orm import Session

from app.models import Booking, BookingStatus, Event
from app.services.events import get_event


def book_tickets(db: Session, *, user_id: int, event_id: int, tickets: int, now: datetime) -> Booking:
    event = get_event(db, event_id)

    db.execute(
        update(Event)
        .where(Event.id == event_id)
        .values(seats_available=Event.seats_available - tickets)
    )
    booking = Booking(
        user_id=user_id,
        event_id=event.id,
        tickets=tickets,
        unit_price=event.price,
        total_price=event.price * tickets,
        status=BookingStatus.CONFIRMED,
        booked_at=now,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking
