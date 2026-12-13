"""Fill an empty database with sample events so the UI has something to show.

Usage, from backend/:
    python -m scripts.seed_demo

Dates are relative to "now", so the catalogue is always upcoming. Events
whose code already exists are skipped, so the script is safe to re-run.
"""
from datetime import datetime, timedelta
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models  # noqa: F401  (registers tables)
from app.clock import utcnow
from app.config import settings
from app.database import Base, make_engine, make_session_factory
from app.models import Event

# (code, name, venue, category, days from now, hour UTC, price, seats, description)
DEMO_EVENTS = [
    ("ARIJIT-PUN", "Arijit Singh Live", "Mahalaxmi Lawns, Pune", "concert", 6, 13, "2499.00", 400,
     "An evening of soulful Bollywood hits under the stars."),
    ("DEVSUMMIT-26", "DevSummit India", "KTPO, Bengaluru", "conference", 12, 4, "1500.00", 250,
     "Two tracks of talks on cloud, AI tooling and developer experience."),
    ("IPL-MI-CSK", "Mumbai vs Chennai", "Wankhede Stadium, Mumbai", "sports", 18, 14, "1800.00", 1200,
     "The classic rivalry, under lights."),
    ("HAMLET-NCPA", "Hamlet", "NCPA Tata Theatre, Mumbai", "theatre", 9, 13, "900.00", 120,
     "A contemporary staging of Shakespeare's tragedy."),
    ("STANDUP-DEL", "Late Night Stand-up", "Kamani Auditorium, Delhi", "comedy", 4, 15, "599.00", 80,
     "Five comics, one mic, zero filters."),
    ("JAZZ-GOA", "Sunset Jazz Sessions", "Hilltop, Vagator, Goa", "concert", 25, 12, "1200.00", 3,
     "Intimate jazz trio as the sun goes down. Very limited seating."),
    ("PROKABADDI", "Pro Kabaddi Finals", "Gachibowli Stadium, Hyderabad", "sports", 32, 13, "450.00", 800,
     "Season finale of the Pro Kabaddi League."),
    ("DESIGN-WKND", "Design Weekend", "Bikaner House, Delhi", "conference", 40, 5, "0.00", 150,
     "Free talks and portfolio reviews for product designers."),
    ("SOLD-OUT-DEMO", "Indie Night (Sold Out)", "Blue Frog, Pune", "concert", 15, 14, "750.00", 0,
     "Shows how a sold-out event looks in the UI."),
]


def seed_demo_events(db: Session, *, now: datetime) -> int:
    """Insert any missing demo events; return how many were created."""
    existing = set(db.scalars(select(Event.code)))
    created = 0
    base_day = now.replace(minute=0, second=0, microsecond=0)
    for code, name, venue, category, days, hour, price, seats, description in DEMO_EVENTS:
        if code in existing:
            continue
        db.add(Event(
            code=code, name=name, venue=venue, category=category, description=description,
            starts_at=(base_day + timedelta(days=days)).replace(hour=hour),
            price=Decimal(price), seats_available=seats,
        ))
        created += 1
    db.commit()
    return created


def main(database_url: str | None = None) -> None:
    engine = make_engine(database_url or settings.database_url)
    Base.metadata.create_all(engine)
    with make_session_factory(engine)() as db:
        created = seed_demo_events(db, now=utcnow())
    print(f"Created {created} demo events")


if __name__ == "__main__":  # pragma: no cover
    main()
