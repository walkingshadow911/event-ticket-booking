# Ticketly: Event Ticket Booking System

A full-stack event ticket booking app built as the Incubyte TDD kata. Users register, browse and search upcoming events, book tickets and cancel their bookings. Admins create, edit and delete events and add seats.

- **Backend:** FastAPI, SQLAlchemy 2, SQLite (file database), JWT auth, pytest. Built test-first; **106 tests, 100% line coverage**.
- **Frontend:** React 19 single-page app with Vite and Tailwind CSS v4, light theme, responsive. **22 Vitest tests** cover the UI rules and whole-page behaviour.

The commit history follows red-green-refactor: each backend behaviour has a `test:` commit with failing tests, then a `feat:` commit that makes them pass, and `refactor:` commits where the code needed tidying (`git log --oneline --reverse`).

---

## Contents

- [Features](#features)
- [Project structure](#project-structure)
- [Running it locally](#running-it-locally)
- [API reference](#api-reference)
- [Business rules and where they are tested](#business-rules-and-where-they-are-tested)
- [Design decisions](#design-decisions)
- [Tests and test report](#tests-and-test-report)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## Features

**Everyone (logged in)**
- Register and log in. Sessions use a JWT that carries the user's id and **role**.
- Browse upcoming events on "ticket stub" cards: date, venue, price and seats left. "Only N left" shows when 10 or fewer seats remain.
- Search and filter by name, venue or city, category, date range and price range. Category chips filter instantly.
- **Book** opens a dialog where you choose a ticket count (1 up to the seats available) and see the live total. The button is disabled, and says why, when the event is **sold out** or **has started**.
- **My Bookings** lists every booking with its status, total, unit price and booking time. **Cancel** appears only on confirmed bookings for events that have not started, and asks for confirmation first.

**Admins**
- An event table with past events included, plus summary stats.
- Create and edit events in a validated form. Server errors such as a duplicate event code are shown inline.
- Add seats, and delete events (with confirmation).

---

## Project structure

```
backend/
  app/
    main.py            create_app() factory: engine, routers, error handlers, CORS
    config.py          settings from environment variables
    database.py        engine / session factory / get_db dependency
    models.py          User, Event, Booking (SQLAlchemy 2 typed models)
    schemas.py         Pydantic request/response contract
    security.py        bcrypt hashing, JWT encode/decode
    deps.py            get_current_user, require_admin, get_now (injectable clock)
    errors.py          domain errors -> HTTP status, readable validation errors
    clock.py           UTC helpers
    services/          business rules (framework-free): auth, events, bookings
    routers/           thin HTTP layer: auth, events, bookings
  scripts/
    seed_admin.py      creates/promotes the admin user (idempotent)
    seed_demo.py       optional sample catalogue (idempotent)
  tests/               pytest suite, each test on its own temporary SQLite file
frontend/
  src/
    api/client.js      fetch wrapper (bearer token, error messages, 401 -> logout)
    auth/              AuthContext (session, role from the JWT claim)
    lib/rules.js       pure UI rules + formatting (unit tested)
    components/        EventCard, BookingDialog, SearchFilters, EventFormDialog, Modal, ...
    pages/             Login, Register, Events, My Bookings, Admin
    App.test.jsx       whole-app tests against a mocked API
docs/
  test-report/         full pytest and Vitest output
  screenshots/
```

---

## Running it locally

### Prerequisites
- **Python 3.10+** (developed on 3.12)
- **Node.js 20.19+** (developed on 24)

### 1. Backend (http://127.0.0.1:8000)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt

# Create the admin user (defaults below, override with env vars)
python -m scripts.seed_admin
# Optional: load 9 sample events dated relative to today
python -m scripts.seed_demo

uvicorn app.main:create_app --factory --reload --port 8000
```

Interactive API docs are at **http://127.0.0.1:8000/docs**. Click *Authorize* and paste a token from `/api/auth/login`.

**Default admin (local development only):** `admin@example.com` / `Admin@12345`.
To choose your own: `ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='...' python -m scripts.seed_admin`.

| Environment variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./event_booking.db` | SQLAlchemy URL (a file DB, created on start-up) |
| `JWT_SECRET` | dev-only value | **Set this outside local dev** |
| `ACCESS_TOKEN_MINUTES` | `120` | Token lifetime |
| `BCRYPT_ROUNDS` | `12` | Password hashing cost (tests use 4) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed browser origins |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | see above | Used by `seed_admin` |

### 2. Frontend (http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` to `http://127.0.0.1:8000`, so no extra configuration is needed. To point a production build at another API, set `VITE_API_URL` before `npm run build`.

### 3. Run the tests

```bash
cd backend && pytest --cov            # 106 tests + coverage table
cd frontend && npm test               # 22 tests
```

---

## API reference

Every endpoint except register and login needs `Authorization: Bearer <token>`. Errors always have the form `{"detail": "<human readable message>"}`.

| Method | Path | Who | Success | Notable errors |
|---|---|---|---|---|
| POST | `/api/auth/register` | anyone | 201 `{access_token, token_type, user}` | 409 email taken, 422 invalid email or password < 8 chars |
| POST | `/api/auth/login` | anyone | 200 `{access_token, token_type, user}` | 401 `Invalid email or password` |
| GET | `/api/events` | user | 200 upcoming events, soonest first | 401 |
| GET | `/api/events/search` | user | 200 filtered events | 422 unknown category |
| POST | `/api/events` | admin | 201 event | 403, 409 duplicate code, 422 |
| PUT | `/api/events/{id}` | admin | 200 event (partial update) | 403, 404, 409 duplicate code, 422 |
| DELETE | `/api/events/{id}` | admin | 204 | 403, 404 |
| POST | `/api/events/{id}/add-seats` | admin | 200 event (`{"seats": 50}`) | 403, 404, 422 not a whole number ≥ 1 |
| POST | `/api/events/{id}/book` | user | 201 booking (`{"tickets": 2}`) | 400 too many / sold out / started, 404, 422 |
| GET | `/api/bookings/me` | user | 200 the caller's bookings, newest first | 401 |
| POST | `/api/bookings/{id}/cancel` | owner | 200 booking (status `cancelled`) | 400 started, 403 not owner, 404, 409 already cancelled |

**Search parameters** (all optional, combined with AND): `name`, `venue` (case-insensitive substring), `category` (`concert`, `conference`, `sports`, `theatre`, `comedy`, `other`), `date_from`, `date_to` (ISO date-times, inclusive), `min_price`, `max_price` (inclusive).

**Event:** `id, code, name, venue, category, description, starts_at (UTC), price, seats_available`
**Booking:** `id, event{id, code, name, venue, category, starts_at}, tickets, unit_price, total_price, status, booked_at, cancelled_at`

---

## Business rules and where they are tested

| Rule | How it is enforced | Tests |
|---|---|---|
| **Unique event code** on create *and* update, with a clear error | Codes are trimmed and upper-cased, then checked before writing (an update excludes the event itself). 409 `Event code X already exists`. Nothing is stored or changed | `test_events_create.py::TestUniqueEventCode`, `test_events_update_delete.py::TestUpdateEvent` |
| **Ticket count** is a whole number ≥ 1 and ≤ seats available, and seats stay unchanged on failure | Schema rejects non-integers, booleans, null and values < 1 (422 `Tickets must be a whole number of at least 1`). Service rejects more than the seats available (400 `Only N seats available` / `This event is sold out`). Each case asserts seats and the bookings table are unchanged | `test_bookings_rules.py::TestTicketCount`, `test_booking_service.py` |
| **No booking past events** | `starts_at <= now` returns 400, including at the exact start instant (the clock is injected) | `test_bookings_rules.py::TestEventTiming` |
| **Booking record** with user, event, tickets, total, time and status | `Booking` stores `unit_price` (a price snapshot) and `total_price = unit_price × tickets` using `Decimal` | `test_bookings_create.py`: exact decimals (10.10 × 3 = 30.30), and the total is unchanged after an admin edits the price |
| **Cancellation:** owner only, before start, never twice, seats returned | Checked in order: exists (404), owner (403, admins included), not already cancelled (409), not started (400). The status change and seat return happen in one transaction | `test_bookings_cancel.py` (9 tests) |
| **Admin-only writes** | `require_admin` reads the `role` claim in the JWT | 403 tests in every admin endpoint file |
| **Auth** | Missing, forged, expired, role-less and orphaned tokens all get 401 | `test_auth_guard.py`, `test_auth.py` |

---

## Design decisions

- **Layers:** routers stay thin and only translate HTTP. Services hold the rules, take a `Session` and plain values, and raise domain errors (`NotFoundError`, `ConflictError`, ...). One handler maps those errors to status codes, so services never import FastAPI.
- **The role lives in the JWT** (`sub` and `role` claims). The admin guard trusts the signed claim. `get_current_user` also checks that the user still exists.
- **Concurrency-safe seats:** booking uses `UPDATE events SET seats = seats - n WHERE id = ? AND seats >= n`, and add-seats and cancellation also use relative updates. Two simultaneous bookings cannot oversell. Cancellation only switches the status if it is still `confirmed`, so a double submit cannot return seats twice.
- **Time is injectable:** `get_now` is a FastAPI dependency, so tests can check the "has started" boundaries exactly by overriding it. Datetimes are stored as naive UTC and returned with an explicit `Z`. The UI converts to local time.
- **Money** uses `Numeric(10,2)` and `Decimal` arithmetic, so totals are exact.
- **Search defaults to upcoming events.** An explicit `date_from` in the past opts into past events (the admin table uses this).
- **Deleting an event deletes its bookings** (cascade). The admin UI warns about this before deleting.
- **Errors are always one readable string.** Pydantic validation errors are flattened into `{"detail": "..."}` too, so the UI can show any error the same way.
- **Test isolation:** `create_app(database_url=...)` builds a fresh engine, and every test gets its own temporary SQLite file (a real file DB, not in-memory).

---

## Tests and test report

Full output: [`docs/test-report/backend-pytest.txt`](docs/test-report/backend-pytest.txt) and [`docs/test-report/frontend-vitest.txt`](docs/test-report/frontend-vitest.txt).

**Backend** (`pytest -v --cov --cov-report=term-missing`): **106 passed in 5.9 s**

```
Name                       Stmts   Miss  Cover
----------------------------------------------
app/clock.py                   7      0   100%
app/config.py                 13      0   100%
app/database.py               18      0   100%
app/deps.py                   37      0   100%
app/errors.py                 29      0   100%
app/main.py                   19      0   100%
app/models.py                 46      0   100%
app/routers/auth.py           17      0   100%
app/routers/bookings.py       17      0   100%
app/routers/events.py         28      0   100%
app/schemas.py               105      0   100%
app/security.py               15      0   100%
app/services/auth.py          21      0   100%
app/services/bookings.py      43      0   100%
app/services/events.py        78      0   100%
scripts/seed_admin.py         28      0   100%
scripts/seed_demo.py          27      0   100%
----------------------------------------------
TOTAL                        548      0   100%
```

Two branches that can only be reached during a race (the conditional `UPDATE` matching no row) are marked `# pragma: no cover`.

**Frontend** (`vitest run`): **22 passed**. 15 cover the pure rules (Book disabled when started or sold out, Cancel eligibility, INR formatting, search params, datetime conversion, error messages). 7 render the whole app against a mocked API (route guards, Book states, booking request body, Cancel visibility, duplicate-code error in the admin form).

---

## Screenshots

| Login | Register |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Register](docs/screenshots/02-register.png) |

> **TODO (author):** add screenshots of the logged-in screens: events dashboard, booking dialog, search results, My Bookings with a cancelled booking, admin table, event form, and a mobile view (`docs/screenshots/03-...png` onward).

---

## My AI Usage

### Tools used
- **Claude Code** (Anthropic), model **Claude Opus 5.5**, in the VS Code extension. It was used as an agent with terminal access, running tests and git commands in the repository.

### How I used it
- **Brief to plan:** I gave Claude Code the assessment PDF and a set of constraints: the stack (FastAPI + SQLAlchemy + SQLite + JWT + pytest; React + Vite + Tailwind, light theme); strict red-green-refactor with a failing `test:` commit before every `feat:` commit; a list of business rules that each had to be tested (unique code on create and update, ticket bounds with seats unchanged, no past bookings, price-at-booking-time totals, cancellation rules); role in the JWT; a seed script for the admin; and the build order (backend, then frontend, then README).
- **Test-first backend:** for each behaviour, the AI wrote the failing tests, ran pytest to confirm they failed and committed them. It then wrote the implementation, re-ran the suite and committed again. Refactor commits followed where useful (configurable bcrypt cost, `list_upcoming` as a search, a shared `UtcDateTime` type).
- **Frontend:** the AI generated the React components and pages, the Tailwind design layer and the Vitest suites.
- **Debugging and review:** the AI fixed a Tailwind v4 build failure (`@apply` on custom classes needs `@utility`). On review it also fixed a fallback branch that could have created a booking without reserving seats, a modal that stole focus on every re-render, and a stepper that produced `NaN`.
- **Docs:** the AI generated the test reports and drafted this README.
- Every AI-assisted commit has a `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer. The full chat history is in [`prompts/`](prompts/).

### Reflection
> **TODO (author):** write this in your own words: how AI changed your workflow, what you checked or changed yourself, where you disagreed with or corrected the AI, and what you would do differently.
