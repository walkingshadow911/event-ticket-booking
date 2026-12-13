# Ticketly: Event Ticket Booking System

A full-stack ticket booking app, built test-first for the Incubyte TDD kata. Users browse, search, book and cancel tickets. Admins manage events and seats.

**Stack:** FastAPI · SQLAlchemy · SQLite · JWT · pytest | React · Vite · Tailwind CSS · Vitest

![Events dashboard](docs/screenshots/03-events.jpg)

## Features

- Register and log in with JWT auth. The token carries the user's role.
- Browse upcoming events. Search by name, venue, category, date range or price range.
- Book tickets. The Book button is disabled when an event is sold out or has started.
- My Bookings, with Cancel shown only while cancelling is still allowed.
- Admins can create, edit and delete events and add seats.

**Business rules** (all enforced server-side and tested):
- Event codes are unique on create and update.
- Tickets must be a whole number from 1 up to the seats available; seats are unchanged when a request is rejected.
- Events that have started can't be booked.
- Total = price at booking time × tickets.
- Only the owner can cancel, only before the event starts, and only once. Cancelling returns the seats.

## Setup

Requires Python 3.10+ and Node 20.19+.

**Backend** (http://127.0.0.1:8000, API docs at `/docs`)

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
python -m scripts.seed_admin     # admin user
python -m scripts.seed_demo      # optional sample events
uvicorn app.main:create_app --factory --reload
```

**Frontend** (http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

**Admin login (local only):** `admin@example.com` / `Admin@12345`. Override it with `ADMIN_EMAIL` / `ADMIN_PASSWORD` when seeding. Set `JWT_SECRET` outside local development.

## API

```
POST   /api/auth/register          POST /api/events/{id}/book        {"tickets": 2}
POST   /api/auth/login             GET  /api/bookings/me
GET    /api/events                 POST /api/bookings/{id}/cancel
GET    /api/events/search?name=&venue=&category=&date_from=&date_to=&min_price=&max_price=
POST   /api/events                 (admin)
PUT    /api/events/{id}            (admin)
DELETE /api/events/{id}            (admin)
POST   /api/events/{id}/add-seats  (admin)   {"seats": 50}
```

## Tests

```bash
cd backend && pytest --cov    # 106 passed, 100% coverage
cd frontend && npm test       # 23 passed
```

Full reports: [backend](docs/test-report/backend-pytest.txt) · [frontend](docs/test-report/frontend-vitest.txt)

The commit history follows red-green-refactor: a failing `test:` commit, then a `feat:` commit, then `refactor:` where needed.

## Screenshots

| | |
|---|---|
| ![Booking](docs/screenshots/05-booking-dialog.jpg) | ![My bookings](docs/screenshots/07-my-bookings.jpg) |
| ![Admin](docs/screenshots/09-admin.jpg) | ![Duplicate code](docs/screenshots/10-event-form-error.jpg) |

![Mobile](docs/screenshots/12-mobile.jpg)

More in [docs/screenshots](docs/screenshots).

## My AI Usage

**Tool:** Claude Code (Claude Opus 5.5) in VS Code, with terminal access and the Claude in Chrome extension.

**How I used it:**
- I gave it the brief plus my constraints: the stack, strict TDD with the failing test committed first, the business rules to test, the role in the JWT, and the build order.
- It wrote the tests and code in red-green-refactor commits, running the test suite at every step.
- It built the React UI, then tested every flow in Chrome, fixed the bugs it found, and took the screenshots.
- It generated the test reports and this README.
- Every AI-assisted commit has a `Co-Authored-By` trailer. Full chat history is in [`prompts/`](prompts/).

**Reflection:**
AI sped up writing the common code and helped me visualize the architecture, so I could spend my time on design instead of boilerplate. I decided the flow of the application and checked that what the AI produced matched my thinking. Nothing it produced surprised or worried me. When bugs came up, such as a Tailwind build error and a layout overflow on mobile, the build, the tests or a check in the browser caught them, and they were fixed. I'm confident explaining the code. On a second review I would focus on the architecture decisions and the flow of the program. Next time I would make the system more robust, with PostgreSQL instead of SQLite, refresh tokens, and end-to-end browser tests in CI.
