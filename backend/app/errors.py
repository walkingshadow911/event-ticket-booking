"""Domain errors raised by the service layer and their HTTP mapping.

Services never import FastAPI; routers stay thin because every domain error
is translated to a ``{"detail": "..."}`` JSON response in one place.
"""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class DomainError(Exception):
    """Base class: a business rule was violated."""

    status_code = 400

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class NotFoundError(DomainError):
    status_code = 404


class ConflictError(DomainError):
    status_code = 409


class AuthenticationError(DomainError):
    status_code = 401


class PermissionDeniedError(DomainError):
    status_code = 403


def describe_validation_error(error: dict) -> str:
    """Turn one Pydantic error into a short human sentence.

    Custom rule messages (raised as ValueError) are shown verbatim; built-in
    ones are prefixed with the field name, e.g. ``tickets: Field required``.
    """
    if error["type"] == "value_error":
        return error["msg"].removeprefix("Value error, ")
    field = ".".join(str(part) for part in error["loc"] if part not in ("body", "query", "path"))
    return f"{field}: {error['msg']}" if field else error["msg"]


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def _handle_validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
        message = "; ".join(describe_validation_error(error) for error in exc.errors())
        return JSONResponse(status_code=422, content={"detail": message})

    @app.exception_handler(DomainError)
    async def _handle_domain_error(_request: Request, exc: DomainError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})
