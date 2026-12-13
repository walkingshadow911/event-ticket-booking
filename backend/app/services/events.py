"""Event catalogue rules."""
from sqlalchemy.orm import Session

from app.clock import to_naive_utc
from app.models import Event
from app.schemas import EventCreate


def create_event(db: Session, data: EventCreate) -> Event:
    fields = data.model_dump()
    fields["category"] = data.category.value
    fields["starts_at"] = to_naive_utc(data.starts_at)
    event = Event(**fields)
    db.add(event)
    db.commit()
    db.refresh(event)
    return event
