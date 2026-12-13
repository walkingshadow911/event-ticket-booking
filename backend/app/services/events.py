"""Event catalogue rules."""
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.clock import to_naive_utc
from app.errors import ConflictError
from app.models import Event
from app.schemas import EventCreate


def normalise_code(code: str) -> str:
    """Codes are case-insensitive identifiers, stored trimmed and upper-cased."""
    return code.strip().upper()


def _ensure_code_available(db: Session, code: str, *, excluding_id: int | None = None) -> None:
    query = select(Event.id).where(Event.code == code)
    if excluding_id is not None:
        query = query.where(Event.id != excluding_id)
    if db.scalar(query) is not None:
        raise ConflictError(f"Event code {code} already exists")


def create_event(db: Session, data: EventCreate) -> Event:
    fields = data.model_dump()
    fields["code"] = normalise_code(data.code)
    fields["category"] = data.category.value
    fields["starts_at"] = to_naive_utc(data.starts_at)
    _ensure_code_available(db, fields["code"])

    event = Event(**fields)
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def list_upcoming(db: Session, *, now: datetime) -> list[Event]:
    """Events that have not started yet, soonest first."""
    query = select(Event).where(Event.starts_at > now).order_by(Event.starts_at, Event.id)
    return list(db.scalars(query))
