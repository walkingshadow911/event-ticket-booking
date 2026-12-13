"""Event catalogue rules."""
from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.clock import to_naive_utc
from app.errors import ConflictError, NotFoundError
from app.models import Event
from app.schemas import Category, EventCreate, EventFilters, EventUpdate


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



def get_event(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise NotFoundError(f"Event {event_id} not found")
    return event


def update_event(db: Session, event_id: int, data: EventUpdate) -> Event:
    event = get_event(db, event_id)
    changes = data.model_dump(exclude_unset=True, exclude_none=True)
    if "code" in changes:
        changes["code"] = normalise_code(changes["code"])
        _ensure_code_available(db, changes["code"], excluding_id=event.id)
    if "category" in changes:
        changes["category"] = Category(changes["category"]).value
    if "starts_at" in changes:
        changes["starts_at"] = to_naive_utc(changes["starts_at"])

    for field, value in changes.items():
        setattr(event, field, value)
    db.commit()
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    db.delete(get_event(db, event_id))
    db.commit()


def _contains(column, text: str):
    """Case-insensitive substring match; LIKE wildcards in the input are literal."""
    escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return column.ilike(f"%{escaped}%", escape="\\")


def search_events(db: Session, filters: EventFilters, *, now: datetime) -> list[Event]:
    """Filter events; without ``date_from`` only upcoming events are considered."""
    query = select(Event)
    if filters.date_from is not None:
        query = query.where(Event.starts_at >= to_naive_utc(filters.date_from))
    else:
        query = query.where(Event.starts_at > now)
    if filters.date_to is not None:
        query = query.where(Event.starts_at <= to_naive_utc(filters.date_to))
    if filters.name:
        query = query.where(_contains(Event.name, filters.name))
    if filters.venue:
        query = query.where(_contains(Event.venue, filters.venue))
    if filters.category is not None:
        query = query.where(Event.category == filters.category.value)
    if filters.min_price is not None:
        query = query.where(Event.price >= filters.min_price)
    if filters.max_price is not None:
        query = query.where(Event.price <= filters.max_price)
    return list(db.scalars(query.order_by(Event.starts_at, Event.id)))


def list_upcoming(db: Session, *, now: datetime) -> list[Event]:
    """Events that have not started yet, soonest first (a search with no filters)."""
    return search_events(db, EventFilters(), now=now)


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    """Atomically increase capacity (safe against concurrent bookings)."""
    event = get_event(db, event_id)
    db.execute(
        update(Event)
        .where(Event.id == event_id)
        .values(seats_available=Event.seats_available + seats)
    )
    db.commit()
    db.refresh(event)
    return event
