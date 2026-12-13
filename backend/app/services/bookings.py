"""Booking rules: reserving seats and cancelling."""
from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.errors import ConflictError, DomainError, NotFoundError, PermissionDeniedError
from app.models import Booking, BookingStatus, Event
from app.schemas import TICKETS_RULE
from app.services.events import get_event


def _ensure_seats(seats_available: int, tickets: int) -> None:
    if tickets < 1:
        raise DomainError(TICKETS_RULE)
    if seats_available == 0:
        raise DomainError("This event is sold out")
    if tickets > seats_available:
        raise DomainError(f"Only {seats_available} seats available")


def book_tickets(db: Session, *, user_id: int, event_id: int, tickets: int, now: datetime) -> Booking:
    event = get_event(db, event_id)
    if event.starts_at <= now:
        raise DomainError("This event has already started and can no longer be booked")
    _ensure_seats(event.seats_available, tickets)

    # Conditional decrement: if a concurrent booking took the seats first,
    # no row matches and nothing changes.
    reserved = db.execute(
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= tickets)
        .values(seats_available=Event.seats_available - tickets)
    )
    if reserved.rowcount != 1:  # pragma: no cover - only reachable under a race
        db.rollback()
        raise ConflictError("Those seats were just taken; please try again")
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


def list_for_user(db: Session, user_id: int) -> list[Booking]:
    """The user's bookings, newest first, with their events loaded."""
    query = (
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(db.scalars(query))


def cancel_booking(db: Session, *, booking_id: int, user_id: int, now: datetime) -> Booking:
    """Cancel the caller's own booking before the event starts; return its seats."""
    booking = db.get(Booking, booking_id)
    if booking is None:
        raise NotFoundError(f"Booking {booking_id} not found")
    if booking.user_id != user_id:
        raise PermissionDeniedError("You can only cancel your own bookings")
    if booking.status == BookingStatus.CANCELLED:
        raise ConflictError("Booking is already cancelled")
    if booking.event.starts_at <= now:
        raise DomainError("Bookings can only be cancelled before the event starts")

    # Flip the status only if it is still confirmed, so a double submit can
    # never return the seats twice.
    flipped = db.execute(
        update(Booking)
        .where(Booking.id == booking_id, Booking.status == BookingStatus.CONFIRMED)
        .values(status=BookingStatus.CANCELLED, cancelled_at=now)
    )
    if flipped.rowcount != 1:  # pragma: no cover - only reachable under a race
        db.rollback()
        raise ConflictError("Booking is already cancelled")
    db.execute(
        update(Event)
        .where(Event.id == booking.event_id)
        .values(seats_available=Event.seats_available + booking.tickets)
    )
    db.commit()
    db.refresh(booking)
    return booking
