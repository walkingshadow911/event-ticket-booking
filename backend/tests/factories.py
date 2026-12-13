"""Small builders shared by the API tests."""
from datetime import datetime, timedelta

from app.clock import utcnow


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def iso(value: datetime) -> str:
    """Serialise a naive-UTC datetime the way a browser would (``...Z``)."""
    return value.replace(microsecond=0).isoformat() + "Z"


def in_days(days: float) -> datetime:
    return utcnow() + timedelta(days=days)


def event_payload(**overrides) -> dict:
    payload = {
        "code": "ROCK-2026",
        "name": "Rock Night",
        "venue": "Phoenix Arena, Pune",
        "category": "concert",
        "description": "Three bands, one night.",
        "starts_at": iso(in_days(30)),
        "price": 49.5,
        "seats_available": 100,
    }
    payload.update(overrides)
    return payload
