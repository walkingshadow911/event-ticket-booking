"""Auth endpoints: register and login."""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import AuthResponse, LoginRequest, RegisterRequest, UserOut
from app.security import create_access_token
from app.services import auth as auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _auth_response(user) -> AuthResponse:
    return AuthResponse(
        access_token=create_access_token(user.id, user.role),
        user=UserOut.model_validate(user),
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    user = auth_service.register_user(
        db, name=payload.name, email=payload.email, password=payload.password
    )
    return _auth_response(user)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    user = auth_service.authenticate(db, email=payload.email, password=payload.password)
    return _auth_response(user)
