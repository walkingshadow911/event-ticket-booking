"""Create (or promote) the admin account.

Usage, from backend/:
    ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='Admin@12345' python -m scripts.seed_admin

Safe to run repeatedly: an existing account with that email is promoted to
admin and its password reset to the given one.
"""
import os

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models  # noqa: F401  (registers tables)
from app.config import settings
from app.database import Base, make_engine, make_session_factory
from app.models import Role, User
from app.security import hash_password
from app.services.auth import normalise_email

DEFAULT_ADMIN_EMAIL = "admin@example.com"
DEFAULT_ADMIN_PASSWORD = "Admin@12345"


def seed_admin(db: Session, *, email: str, password: str, name: str = "Administrator") -> User:
    email = normalise_email(email)
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(name=name, email=email)
        db.add(user)
    user.role = Role.ADMIN
    user.password_hash = hash_password(password)
    db.commit()
    db.refresh(user)
    return user


def main(database_url: str | None = None) -> None:
    engine = make_engine(database_url or settings.database_url)
    Base.metadata.create_all(engine)
    with make_session_factory(engine)() as db:
        user = seed_admin(
            db,
            email=os.getenv("ADMIN_EMAIL", DEFAULT_ADMIN_EMAIL),
            password=os.getenv("ADMIN_PASSWORD", DEFAULT_ADMIN_PASSWORD),
            name=os.getenv("ADMIN_NAME", "Administrator"),
        )
    print(f"Admin ready: {user.email}")


if __name__ == "__main__":  # pragma: no cover
    main()
