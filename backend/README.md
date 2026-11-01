# CampusSync Backend

The backend REST API for **CampusSync**, a full-stack campus resource management system. It provides secure user authentication, physical resource management, and a concurrency-safe booking engine.

## 🚀 Tech Stack

* **Framework:** [FastAPI](https://fastapi.tiangolo.com/) (Python)
* **Database:** PostgreSQL
* **ORM:** SQLAlchemy
* **Migrations:** Alembic
* **Authentication:** JWT (JSON Web Tokens) & OAuth2
* **Security:** bcrypt (Password Hashing)
* **Server:** Uvicorn

## ✨ Core Features

* **Stateless Authentication:** Secure JWT-based login flow utilizing FastAPI's native `OAuth2PasswordBearer`.
* **Optimistic Locking:** Prevents database race conditions and double-booking overlaps using SQLAlchemy's `version_id_col` and `StaleDataError` handling. Returns standard `409 Conflict` HTTP responses on concurrency violations.
* **Modular Architecture:** Clean separation of concerns routing across `api`, `core`, `crud`, `models`, and `schemas`.

## 🛠️ Local Development Setup

### 1. Prerequisites
Ensure you have Python 3.10+ and PostgreSQL installed on your system.

### 2. Environment Setup
Navigate to the `backend` directory and create a virtual environment:
```bash
cd backend
python3 -m venv venv
source venv/bin/activate