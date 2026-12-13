"""FastAPI application factory."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app import models  # noqa: F401  (registers ORM tables on Base.metadata)
from app.database import Base, make_engine, make_session_factory
from app.errors import register_error_handlers
from app.routers import auth, bookings, events


def create_app(database_url: str | None = None) -> FastAPI:
    app = FastAPI(title="Event Ticket Booking API", version="1.0.0")

    engine = make_engine(database_url or settings.database_url)
    Base.metadata.create_all(engine)
    app.state.engine = engine
    app.state.session_factory = make_session_factory(engine)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    app.include_router(auth.router)
    app.include_router(events.router)
    app.include_router(bookings.router)
    return app

