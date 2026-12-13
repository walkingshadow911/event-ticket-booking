"""Booking endpoints (any logged-in user)."""
from datetime import datetime

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import CurrentUser, get_current_user, get_now
from app.schemas import BookingOut, BookingRequest
from app.services import bookings as booking_service

router = APIRouter(prefix="/api", tags=["bookings"])


@router.post("/events/{event_id}/book", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def book_tickets(
    event_id: int,
    payload: BookingRequest,
    db: Session = Depends(get_db),
    now: datetime = Depends(get_now),
    user: CurrentUser = Depends(get_current_user),
):
    return booking_service.book_tickets(
        db, user_id=user.id, event_id=event_id, tickets=payload.tickets, now=now
    )


@router.get("/bookings/me", response_model=list[BookingOut])
def my_bookings(
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(get_current_user),
):
    return booking_service.list_for_user(db, user.id)


@router.post("/bookings/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    now: datetime = Depends(get_now),
    user: CurrentUser = Depends(get_current_user),
):
    return booking_service.cancel_booking(db, booking_id=booking_id, user_id=user.id, now=now)
