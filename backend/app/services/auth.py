"""User registration and authentication rules."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import AuthenticationError, ConflictError
from app.models import Role, User
from app.security import hash_password, verify_password


def normalise_email(email: str) -> str:
    return email.strip().lower()


def register_user(db: Session, *, name: str, email: str, password: str) -> User:
    """Create a regular user. Self-registration can never grant admin."""
    email = normalise_email(email)
    if db.scalar(select(User).where(User.email == email)) is not None:
        raise ConflictError(f"Email {email} is already registered")

    user = User(name=name.strip(), email=email, password_hash=hash_password(password), role=Role.USER)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate(db: Session, *, email: str, password: str) -> User:
    """Return the user for valid credentials; one generic error otherwise."""
    user = db.scalar(select(User).where(User.email == normalise_email(email)))
    if user is None or not verify_password(password, user.password_hash):
        raise AuthenticationError("Invalid email or password")
    return user
