"""Pydantic request/response schemas (the API contract)."""
from datetime import datetime, timezone
from decimal import Decimal
from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StrictInt, field_validator

# --- auth -----------------------------------------------------------------


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- events ---------------------------------------------------------------


class Category(str, Enum):
    CONCERT = "concert"
    CONFERENCE = "conference"
    SPORTS = "sports"
    THEATRE = "theatre"
    COMEDY = "comedy"
    OTHER = "other"


Code = Annotated[str, Field(min_length=1, max_length=32)]
Name = Annotated[str, Field(min_length=1, max_length=200)]
Price = Annotated[Decimal, Field(ge=0, max_digits=10, decimal_places=2)]
SeatCount = Annotated[StrictInt, Field(ge=0)]


class EventCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    code: Code
    name: Name
    venue: Name
    category: Category
    description: str = Field(default="", max_length=2000)
    starts_at: datetime
    price: Price
    seats_available: SeatCount


class EventUpdate(BaseModel):
    """Partial update: only the fields sent are changed."""

    model_config = ConfigDict(str_strip_whitespace=True)

    code: Code | None = None
    name: Name | None = None
    venue: Name | None = None
    category: Category | None = None
    description: str | None = Field(default=None, max_length=2000)
    starts_at: datetime | None = None
    price: Price | None = None
    seats_available: SeatCount | None = None


class EventFilters(BaseModel):
    """Optional search filters, combined with AND. Ranges are inclusive."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str | None = Field(default=None, max_length=200)
    venue: str | None = Field(default=None, max_length=200)
    category: Category | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    min_price: Decimal | None = Field(default=None, ge=0)
    max_price: Decimal | None = Field(default=None, ge=0)


class AddSeatsRequest(BaseModel):
    seats: Annotated[StrictInt, Field(ge=1)]


def _as_utc(value: datetime) -> datetime:
    """Stored datetimes are naive UTC; expose them as explicit UTC."""
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    venue: str
    category: str
    description: str
    starts_at: datetime
    price: float
    seats_available: int

    _utc = field_validator("starts_at")(_as_utc)


# --- bookings -------------------------------------------------------------


TICKETS_RULE = "Tickets must be a whole number of at least 1"


class BookingRequest(BaseModel):
    tickets: int

    @field_validator("tickets", mode="before")
    @classmethod
    def _whole_number_of_at_least_one(cls, value):
        # bool is a subclass of int in Python, so exclude it explicitly.
        if isinstance(value, bool) or not isinstance(value, int) or value < 1:
            raise ValueError(TICKETS_RULE)
        return value


class EventSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    venue: str
    category: str
    starts_at: datetime

    _utc = field_validator("starts_at")(_as_utc)


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event: EventSummary
    tickets: int
    unit_price: float
    total_price: float
    status: str
    booked_at: datetime
    cancelled_at: datetime | None = None

    _utc = field_validator("booked_at", "cancelled_at")(
        lambda value: None if value is None else _as_utc(value)
    )
