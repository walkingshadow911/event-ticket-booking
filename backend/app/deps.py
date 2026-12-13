"""Request-scoped dependencies: current user, admin guard and clock."""
from dataclasses import dataclass
from datetime import datetime

import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.clock import utcnow
from app.database import get_db
from app.errors import AuthenticationError, PermissionDeniedError
from app.models import Role, User
from app.security import decode_access_token

_bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class CurrentUser:
    id: int
    role: str

    @property
    def is_admin(self) -> bool:
        return self.role == Role.ADMIN


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
) -> CurrentUser:
    """Authenticate the bearer token. The role is taken from the JWT claim."""
    if credentials is None:
        raise AuthenticationError("Not authenticated")
    try:
        claims = decode_access_token(credentials.credentials)
        user_id = int(claims["sub"])
        role = claims["role"]
    except (jwt.PyJWTError, KeyError, ValueError):
        raise AuthenticationError("Invalid or expired token") from None
    if db.get(User, user_id) is None:
        raise AuthenticationError("Invalid or expired token")
    return CurrentUser(id=user_id, role=role)


def require_admin(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    if not user.is_admin:
        raise PermissionDeniedError("Admin privileges required")
    return user


def get_now() -> datetime:
    """Current naive-UTC time; overridden in tests to travel in time."""
    return utcnow()
