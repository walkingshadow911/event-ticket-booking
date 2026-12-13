"""Event endpoints. Reads need a login; writes need the admin role."""
from datetime import datetime

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import CurrentUser, get_current_user, get_now, require_admin
from app.schemas import AddSeatsRequest, EventCreate, EventFilters, EventOut, EventUpdate
from app.services import events as event_service

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    _admin: CurrentUser = Depends(require_admin),
):
    return event_service.create_event(db, payload)


@router.get("", response_model=list[EventOut])
def list_upcoming_events(
    db: Session = Depends(get_db),
    now: datetime = Depends(get_now),
    _user: CurrentUser = Depends(get_current_user),
):
    return event_service.list_upcoming(db, now=now)


@router.get("/search", response_model=list[EventOut])
def search_events(
    filters: Annotated[EventFilters, Query()],
    db: Session = Depends(get_db),
    now: datetime = Depends(get_now),
    _user: CurrentUser = Depends(get_current_user),
):
    return event_service.search_events(db, filters, now=now)


@router.put("/{event_id}", response_model=EventOut)
def update_event(
    event_id: int,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    _admin: CurrentUser = Depends(require_admin),
):
    return event_service.update_event(db, event_id, payload)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    _admin: CurrentUser = Depends(require_admin),
) -> Response:
    event_service.delete_event(db, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventOut)
def add_seats(
    event_id: int,
    payload: AddSeatsRequest,
    db: Session = Depends(get_db),
    _admin: CurrentUser = Depends(require_admin),
):
    return event_service.add_seats(db, event_id, payload.seats)
