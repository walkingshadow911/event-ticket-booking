"""Event endpoints. Reads need a login; writes need the admin role."""
from datetime import datetime

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import CurrentUser, get_current_user, get_now, require_admin
from app.schemas import EventCreate, EventOut, EventUpdate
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


@router.put("/{event_id}", response_model=EventOut)
def update_event(
    event_id: int,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    _admin: CurrentUser = Depends(require_admin),
):
    return event_service.update_event(db, event_id, payload)
