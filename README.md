# CampusSync — Concurrency-Safe Campus Resource Allocator

A full-stack campus facility and equipment booking system engineered to prevent double bookings and lost updates under high concurrent load. Built with FastAPI, React, and PostgreSQL, combining **pessimistic row-level locking** for reservation creation with **version-based optimistic locking** for updates.

## Tech Stack
* **Backend:** Python, FastAPI, SQLAlchemy ORM, Pydantic v2, Uvicorn
* **Database:** PostgreSQL
* **Frontend:** React (Vite), React Router, Tailwind CSS, Axios
* **Auth & Testing:** JWT (OAuth2 Bearer), bcrypt, `httpx` + `asyncio`

---

## Engineering Decisions & Trade-offs

Most booking apps fail under concurrent traffic because they rely on naive check-then-insert queries. CampusSync uses a hybrid locking strategy tailored to each operation:

| Operation | Strategy | Why This Approach? |
| :--- | :--- | :--- |
| **Create Booking** (`POST /api/bookings/`) | **Pessimistic Locking** (`SELECT ... FOR UPDATE`) | Optimistic locking cannot protect against inserting a brand-new overlapping row (phantom read). Locking the parent `Resource` row via `.with_for_update()` serializes competing requests for the *same* room while allowing bookings for *different* rooms to run in parallel. |
| **Update / Cancel** (`PATCH /api/bookings/{id}/status`) | **Optimistic Locking** (`version` column) | Holding database locks while a user views a screen doesn't scale. Every `Booking` tracks a `version` integer; clients must send `expected_version`. Stale requests are rejected with `HTTP 409 Conflict`, preventing silent overwrites. |
| **Resource Removal** (`PATCH /api/resources/{id}/toggle`) | **Soft Delete** (`is_active` flag) | Hard-deleting a room breaks foreign keys and erases historical booking records. Toggling `is_active` hides the room from students while preserving audit history. |

---

## Concurrency Stress-Test Verification

Verified using `backend/app/test_concurrency.py`, which fires **10 simultaneous async HTTP requests** via `httpx` and `asyncio.gather()`:

```text
--- TEST 1: 10 Simultaneous Booking Creations (Same Room & Slot) ---
Summary: 1 succeeded (HTTP 201), 9 blocked (HTTP 409 Conflict).

--- TEST 2: 10 Simultaneous Cancellations (Stale version=1) ---
Summary: 1 succeeded (HTTP 200), 9 blocked (HTTP 409 Conflict).
```

---

## Database Schema Overview

* **`users`**: `id`, `name`, `email` (unique), `hashed_password`
* **`resources`**: `id`, `name`, `type`, `capacity`, `is_active` (soft-delete flag)
* **`bookings`**: `id`, `resource_id` (FK), `user_id` (FK), `start_time`, `end_time`, `status`, `version` (optimistic lock counter)

---

## Core Features & Security
* **Role-Based Access Control (RBAC):** Enforced on both React routes and FastAPI dependencies (`403 Forbidden` on unauthorized admin actions).
* **Dual-Layer Validation:** Past dates and invalid time ranges (`end_time <= start_time`) are blocked on the React form and enforced server-side via Pydantic v2 `@model_validator`.
* **Live Schedule & Discovery:** Real-time booked-slot viewer inside the booking modal, plus instant client-side search and dynamic resource type filtering.

---

## Local Setup

### 1. Backend
```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
```
Create a `backend/.env` file:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/campus_sync
SECRET_KEY=your_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
```
Start the server:
```bash
uvicorn app.main:app --reload
```
*(Interactive Swagger UI available at `http://localhost:8000/docs`)*

### 2. Frontend
```bash
cd frontend
npm install && npm run dev
```
*(Runs at `http://localhost:5173`)*

### 3. Run the Concurrency Stress Test
With the backend running, update the test credentials in `backend/app/test_concurrency.py` and run:
```bash
python app/test_concurrency.py
```

---

## Future Improvements
* **Database-Level Exclusion Constraint:** Add PostgreSQL `EXCLUDE USING GIST` on `(resource_id, tstzrange(start_time, end_time))` as a final safety net against overlapping intervals.
* **Containerization:** Add a `docker-compose.yml` to spin up PostgreSQL, FastAPI, and Vite with a single command.
* **Automated CI:** Run `pytest` and the concurrency test suite automatically via GitHub Actions on every push.