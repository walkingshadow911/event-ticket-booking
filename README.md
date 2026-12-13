<div align="center">

<img src="frontend/public/ticket.svg" width="72" alt="Ticketly logo" />

# Ticketly

**A full-stack event ticket booking system, built test-first.**

Browse concerts, conferences, sports and theatre. Book seats in seconds, cancel while you still can.
Admins run the catalogue.

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-0F172A?logo=tailwindcss&logoColor=38BDF8)
<br/>
![Backend tests](https://img.shields.io/badge/pytest-106_passing-2ea44f)
![Coverage](https://img.shields.io/badge/coverage-100%25-2ea44f)
![Frontend tests](https://img.shields.io/badge/vitest-23_passing-2ea44f)
![TDD](https://img.shields.io/badge/workflow-red%E2%80%93green%E2%80%93refactor-e11d48)

[Features](#features) · [Screenshots](#screenshots) · [Quick start](#quick-start) · [API](#api-reference) · [Business rules](#business-rules) · [Architecture](#architecture) · [Tests](#tests) · [My AI Usage](#my-ai-usage)

<br/>

<img src="docs/screenshots/03-events.jpg" alt="Ticketly events dashboard" width="900" />

</div>

---

<a id="features"></a>

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### For everyone
- 🔐 **Register and log in.** The JWT carries your user id and **role**.
- 🎟️ **Ticket-stub event cards** show the date, venue, price and seats left ("Only 3 left" appears in amber).
- 🔎 **Search and filter** by name, venue or city, category, date range and price range.
- 🛒 **Book** in a dialog: choose 1 up to the seats available and see the live total. The button is **disabled when sold out or started**, and says why.
- 📋 **My Bookings** shows confirmed, cancelled and attended bookings, with **Cancel** offered only while it's still allowed.
- 📱 **Responsive** from a 390px phone to a wide desktop.

</td>
<td width="50%" valign="top">

### For admins
- 📊 **Dashboard:** totals, upcoming events, open seats and sold-out events.
- ➕ **Create and ✏️ edit** events in a validated form. API errors such as a duplicate code show inline.
- 💺 **Add seats** to any event.
- 🗑️ **Delete** events, with confirmation.
- 🕰️ Past events are listed too, marked "Past".

### Under the hood
- ⚖️ Every business rule is enforced **server-side** and covered by tests.
- 🔒 Seat counts change through **atomic SQL updates**, so two simultaneous bookings can't oversell.
- 🧪 **106 backend tests at 100% coverage**, plus 23 frontend tests.

</td>
</tr>
</table>

---

<a id="screenshots"></a>

## 📸 Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/04-search.jpg" alt="Search with filters" /><p align="center"><sub><b>Search and filters:</b> venue "Mumbai", max ₹1,000</sub></p></td>
<td width="50%"><img src="docs/screenshots/05-booking-dialog.jpg" alt="Booking dialog" /><p align="center"><sub><b>Booking dialog:</b> 1 up to the seats available, live total</sub></p></td>
</tr>
<tr>
<td><img src="docs/screenshots/06-booking-confirmed.jpg" alt="Booking confirmed" /><p align="center"><sub><b>Booked:</b> seats drop from 120 to 118, a toast confirms, and "Sold out" is disabled</sub></p></td>
<td><img src="docs/screenshots/07-my-bookings.jpg" alt="My bookings" /><p align="center"><sub><b>My Bookings:</b> a cancelled and a confirmed booking</sub></p></td>
</tr>
<tr>
<td><img src="docs/screenshots/08-cancel-confirm.jpg" alt="Cancel confirmation" /><p align="center"><sub><b>Cancel:</b> in-app confirmation, then the seats are returned</sub></p></td>
<td><img src="docs/screenshots/09-admin.jpg" alt="Admin dashboard" /><p align="center"><sub><b>Admin:</b> stats and event management</sub></p></td>
</tr>
<tr>
<td><img src="docs/screenshots/10-event-form-error.jpg" alt="Duplicate event code error" /><p align="center"><sub><b>Unique event code:</b> the API's 409 shown inline</sub></p></td>
<td><img src="docs/screenshots/11-add-seats.jpg" alt="Add seats dialog" /><p align="center"><sub><b>Add seats</b> (admin)</sub></p></td>
</tr>
<tr>
<td><img src="docs/screenshots/01-login.png" alt="Login" /><p align="center"><sub><b>Login</b></sub></p></td>
<td><img src="docs/screenshots/02-register.png" alt="Register" /><p align="center"><sub><b>Register</b></sub></p></td>
</tr>
</table>

<div align="center">
<img src="docs/screenshots/12-mobile.jpg" alt="Mobile views" width="900" />
<p><sub><b>Mobile (390px):</b> events, My Bookings, and the booking sheet</sub></p>
</div>

---

<a id="quick-start"></a>

## 🚀 Quick start

> **Prerequisites:** Python **3.10+** (developed on 3.12) and Node.js **20.19+** (developed on 24).

### 1 · Backend: http://127.0.0.1:8000

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate              # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt

python -m scripts.seed_admin           # creates the admin user (idempotent)
python -m scripts.seed_demo            # optional: 9 sample events dated from today

uvicorn app.main:create_app --factory --reload --port 8000
```

Interactive API docs: **http://127.0.0.1:8000/docs**. Click *Authorize* and paste a token from `/api/auth/login`.

### 2 · Frontend: http://localhost:5173

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` to the backend, so there's nothing to configure.

### 3 · Log in

| Role | How |
|---|---|
| 👤 User | Click **Create an account** on the login page |
| 🛡️ Admin | `admin@example.com` / `Admin@12345`, created by `seed_admin`. **Local development only.** Use your own with `ADMIN_EMAIL=… ADMIN_PASSWORD=… python -m scripts.seed_admin` |

<details>
<summary><b>⚙️ Environment variables</b></summary>

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./event_booking.db` | SQLAlchemy URL (a file DB, created on start-up) |
| `JWT_SECRET` | dev-only value | **Set this outside local dev** |
| `ACCESS_TOKEN_MINUTES` | `120` | Token lifetime |
| `BCRYPT_ROUNDS` | `12` | Password hashing cost (the test suite uses 4) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed browser origins |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | see above | Read by `seed_admin` |
| `VITE_API_URL` *(frontend)* | empty (same origin) | API base URL for a production build |

</details>

---

<a id="api-reference"></a>

## 🔌 API reference

All endpoints except register and login need `Authorization: Bearer <token>`. Every error has the form `{"detail": "<readable message>"}`.

| Method | Path | Who | Success | Notable errors |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | anyone | `201` token + user | `409` email taken · `422` bad email / short password |
| `POST` | `/api/auth/login` | anyone | `200` token + user | `401` invalid email or password |
| `GET` | `/api/events` | user | `200` upcoming, soonest first | `401` |
| `GET` | `/api/events/search` | user | `200` filtered list | `422` unknown category |
| `POST` | `/api/events` | admin | `201` event | `403` · `409` duplicate code · `422` |
| `PUT` | `/api/events/{id}` | admin | `200` event (partial update) | `403` · `404` · `409` duplicate code · `422` |
| `DELETE` | `/api/events/{id}` | admin | `204` | `403` · `404` |
| `POST` | `/api/events/{id}/add-seats` | admin | `200` event · body `{"seats": 50}` | `403` · `404` · `422` |
| `POST` | `/api/events/{id}/book` | user | `201` booking · body `{"tickets": 2}` | `400` too many / sold out / started · `404` · `422` |
| `GET` | `/api/bookings/me` | user | `200` own bookings, newest first | `401` |
| `POST` | `/api/bookings/{id}/cancel` | owner | `200` booking (`cancelled`) | `400` started · `403` not owner · `404` · `409` already cancelled |

**Search parameters** (all optional, combined with AND): `name`, `venue` (case-insensitive substring) · `category` (`concert` `conference` `sports` `theatre` `comedy` `other`) · `date_from`, `date_to` (ISO date-times, inclusive) · `min_price`, `max_price` (inclusive).

---

<a id="business-rules"></a>

## ⚖️ Business rules and where they're tested

| Rule | How it's enforced | Tests |
|---|---|---|
| **Unique event code** on create *and* update | Codes are trimmed and upper-cased before the check (an update excludes the event itself). Returns `409 Event code X already exists`, and nothing is written | `test_events_create.py::TestUniqueEventCode` · `test_events_update_delete.py` |
| **Ticket count** is a whole number, ≥ 1 and ≤ seats available, and seats stay unchanged on failure | The schema rejects floats, strings, booleans, null and values < 1 with a `422`. The service rejects more than the seats available, or a sold-out event, with a `400`. Each case asserts the seat count and the bookings table are unchanged | `test_bookings_rules.py::TestTicketCount` · `test_booking_service.py` |
| **No booking past events** | `starts_at <= now` returns `400`, including at the exact start instant (the clock is injectable) | `test_bookings_rules.py::TestEventTiming` |
| **Booking record:** user, event, tickets, total, time, status | `unit_price` is a snapshot of the price, and `total = unit_price × tickets` is computed with `Decimal` | `test_bookings_create.py`: 10.10 × 3 = 30.30 exactly, and the total is unchanged after a price edit |
| **Cancel:** owner only, before start, never twice, seats returned | Checked in order: `404` → `403` (admins included) → `409` already cancelled → `400` started. The status change and seat return share one transaction | `test_bookings_cancel.py` (9 tests) |
| **Admin-only writes** | `require_admin` checks the `role` claim in the signed JWT | a `403` test on every admin endpoint |
| **Authentication** | Missing, forged, expired, role-less and orphaned tokens all get `401` | `test_auth_guard.py` · `test_auth.py` |

---

<a id="architecture"></a>

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Browser["React SPA (Vite + Tailwind)"]
        UI["Pages & components"] --> API["api/client.js<br/>Bearer token · error messages"]
        Auth["AuthContext<br/>role from JWT claim"] --- UI
    end
    API -- "/api (Vite proxy)" --> R
    subgraph Server["FastAPI"]
        R["Routers<br/>(thin HTTP layer)"] --> D["deps.py<br/>get_current_user · require_admin · get_now"]
        R --> S["Services<br/>(business rules, framework-free)"]
        S -- "domain errors" --> E["errors.py → HTTP status"]
        S --> M["SQLAlchemy models"]
    end
    M --> DB[("SQLite file")]
```

```mermaid
sequenceDiagram
    participant U as User
    participant A as POST /events/{id}/book
    participant S as booking service
    participant DB as SQLite
    U->>A: {"tickets": 2} + Bearer JWT
    A->>A: validate body (whole number ≥ 1) and token
    A->>S: book_tickets(user, event, 2, now)
    S->>DB: load event
    S->>S: started? sold out? tickets > seats?
    S->>DB: UPDATE events SET seats = seats - 2<br/>WHERE id = ? AND seats >= 2
    S->>DB: INSERT booking (unit_price snapshot, total, confirmed)
    S-->>U: 201 booking
```

<details>
<summary><b>📁 Project structure</b></summary>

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
    services/          auth, events, bookings: the business rules
    routers/           auth, events, bookings: HTTP only
  scripts/             seed_admin.py, seed_demo.py
  tests/               pytest suite, one temporary SQLite file per test
frontend/
  src/
    api/client.js      fetch wrapper (bearer token, errors, 401 -> logout)
    auth/              AuthContext
    lib/rules.js       pure UI rules + formatting (unit tested)
    components/        EventCard, BookingDialog, SearchFilters, EventFormDialog, Modal, ...
    pages/             Login, Register, Events, MyBookings, Admin
    App.test.jsx       whole-app tests against a mocked API
docs/                  screenshots + full test reports
```

</details>

<details>
<summary><b>🧭 Design decisions</b></summary>

- **Thin routers, framework-free services.** Services take a `Session` and plain values and raise domain errors (`NotFoundError`, `ConflictError`, …). One handler maps those errors to status codes, so the rules can be tested and reused without HTTP.
- **The role lives in the JWT** (`sub` and `role` claims). The admin guard trusts the signed claim, and `get_current_user` also checks that the user still exists.
- **Concurrency-safe seats.** Every seat change is a relative `UPDATE`. A booking only matches the row when `seats >= n`. Cancellation only switches the status while it is still `confirmed`, so a double submit can't return seats twice.
- **An injectable clock.** `get_now` is a FastAPI dependency, so tests can pin the "has started" boundary exactly. Times are stored as naive UTC, returned with an explicit `Z`, and shown in local time.
- **Money is exact:** `Numeric(10,2)` and `Decimal` arithmetic.
- **Search defaults to upcoming events.** An explicit past `date_from` opts into past events (the admin table uses this).
- **Deleting an event deletes its bookings.** The admin UI warns about this first.
- **One error shape.** Pydantic validation errors are flattened to `{"detail": "..."}` too, so the UI shows every error the same way.
- **Real file DB in tests.** `create_app(database_url=…)` builds a fresh engine on a temporary SQLite file for each test.

</details>

---

<a id="tests"></a>

## 🧪 Tests and test report

```bash
cd backend && pytest --cov      # 106 passed, 100% coverage
cd frontend && npm test         # 23 passed
```

Full output: [`docs/test-report/backend-pytest.txt`](docs/test-report/backend-pytest.txt) · [`docs/test-report/frontend-vitest.txt`](docs/test-report/frontend-vitest.txt)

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

Two branches that can only run during a race (the conditional `UPDATE` matching no row) are marked `# pragma: no cover`.

**Frontend** (`vitest run`): **23 passed**
- 16 unit tests on `lib/rules.js`: Book blocked when started (checked before sold out), Cancel eligibility, INR formatting, search query building, datetime-local ↔ UTC, error messages.
- 7 whole-app tests against a mocked API: login redirect, admin route guard, Book button states, the booking request body, Cancel visibility, and a duplicate-code error in the admin form.

**TDD in the history:** each backend behaviour is a `test:` commit (red) followed by a `feat:` commit (green), with `refactor:` commits where they helped. Run `git log --oneline --reverse` to see it.

---

<a id="my-ai-usage"></a>

## 🤖 My AI Usage

### Tools
- **Claude Code** (Anthropic), model **Claude Opus 5.5**, in the VS Code extension. It worked as an agent with terminal access, running tests and git in this repository, and drove Chrome through the Claude in Chrome extension to check the UI and take the screenshots.

### How I used it
- **Brief to plan.** I gave Claude Code the assessment PDF and a set of constraints: the stack (FastAPI + SQLAlchemy + SQLite + JWT + pytest; React + Vite + Tailwind, light theme); strict red-green-refactor with a failing `test:` commit before every `feat:`; the business rules that each needed tests (unique code on create *and* update, ticket bounds with seats unchanged, no past bookings, price-at-booking-time totals, cancellation rules); role in the JWT; a seed script for the admin; and the order (backend, then frontend, then README).
- **Test-first backend.** For each behaviour the AI wrote the failing tests, ran pytest to confirm they failed and committed. It then implemented, re-ran the suite and committed again. Refactors followed where useful (configurable bcrypt cost, `list_upcoming` as an unfiltered search, a shared `UtcDateTime` type).
- **Frontend.** The AI generated the React components and pages, the Tailwind design layer and the Vitest suites. It then clicked through every flow in Chrome (register, search, book, cancel, admin create/edit/add seats, mobile widths) and fixed what it found.
- **Bugs caught along the way:**
  - a Tailwind v4 build failure (`@apply` on custom classes needs `@utility`);
  - a race fallback that could have created a booking without reserving seats;
  - a modal that stole focus on every re-render;
  - a stepper that produced `NaN` and read stale counts on rapid clicks;
  - stat tiles overflowing at 390px;
  - a page that shifted sideways when the scrollbar appeared;
  - a grammar slip in the search results.
- **Docs.** The AI generated the test reports, screenshots and this README.
- Every AI-assisted commit ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The complete chat history is in [`prompts/`](prompts/).

### Reflection
> **TODO (author):** write this in your own words: how AI changed your workflow, what you reviewed or changed yourself, where you disagreed with or corrected the AI, and what you would do differently next time.
