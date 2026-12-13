"""Behaviour of the demo catalogue script (scripts/seed_demo.py)."""
from sqlalchemy import select

from app.clock import utcnow
from app.models import Event
from scripts.seed_demo import main, seed_demo_events


def test_creates_upcoming_events_across_every_category(db_session):
    now = utcnow()

    created = seed_demo_events(db_session, now=now)

    events = db_session.scalars(select(Event)).all()
    assert created == len(events) >= 6
    assert all(event.starts_at > now for event in events)
    assert {event.category for event in events} >= {"concert", "conference", "sports", "theatre"}


def test_is_idempotent(db_session):
    seed_demo_events(db_session, now=utcnow())

    assert seed_demo_events(db_session, now=utcnow()) == 0


def test_main_seeds_the_given_database(tmp_path, capsys):
    main(database_url=f"sqlite:///{tmp_path / 'demo.db'}")

    assert "demo events" in capsys.readouterr().out
