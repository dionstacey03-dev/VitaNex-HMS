# VitaNex HMS

**Smart Hospital Management System** — *Smarter Care. Connected Health.*

VitaNex HMS is a full-stack demonstration hospital-management application built with React, TypeScript, Vite, Tailwind CSS, FastAPI, SQLAlchemy and Alembic. It includes patient records, appointments, staff and departments, electronic medical records, OPD queues, inpatient beds and admissions, emergency cases, laboratory, pharmacy, radiology, billing, inventory, reports, notifications, settings and audit logs.

> **Clinical safety notice:** This repository is for learning, development and demonstration only. It is not certified, validated or approved for clinical use. Do not use it to make medical decisions or store real patient information. The demo account and sample records are not production-safe. A formal security, privacy, clinical-safety and regulatory assessment is required before any real-world use.

## Repository layout

The application source is under `VitaNex-HMS-clean/`:
- `backend/` — FastAPI service, SQLAlchemy models and Alembic migrations.
- `frontend/` — React/TypeScript application.
- `.env.example` — configuration template.
- `FIXES_APPLIED.md` — historical notes from the initial project cleanup.

## Requirements

- Python 3.10+
- Node.js 18+
- npm

## Local development

### Backend (Windows PowerShell)

```powershell
cd VitaNex-HMS-clean\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:ENVIRONMENT = "development"
$env:HOSPITAL_TIMEZONE = "Asia/Colombo"
python run.py
```

The API listens on `http://127.0.0.1:8000`. Development API documentation is available at `http://127.0.0.1:8000/docs`, and the health endpoint is `http://127.0.0.1:8000/health`.

On first development startup, the backend creates a local SQLite database and seeds demonstration records. The demo login is `admin` / `vitanex123`. Use it only on a local development machine; never expose the seeded account or database to the public internet.

### Frontend

Open another terminal:

```powershell
cd VitaNex-HMS-clean\frontend
npm ci
npm run dev
```

Vite serves the UI at `http://localhost:5173` and proxies API requests to `http://127.0.0.1:8000` by default. Set `VITE_API_PROXY_TARGET` when the local backend runs elsewhere.

Build the frontend:

```powershell
npm run build
```

## Environment configuration

Copy `.env.example` to the appropriate service environment and set values for that environment.

| Variable | Purpose |
|---|---|
| `ENVIRONMENT` | Use `development` locally and `production` for a deployed API |
| `SECRET_KEY` | Required in production; use a unique, high-entropy secret |
| `DATABASE_URL` | SQLAlchemy database connection URL |
| `HOSPITAL_TIMEZONE` | Defaults to `Asia/Colombo`; use an IANA timezone |
| `CORS_ORIGINS` | Comma-separated exact frontend origins, without paths |
| `VITE_API_BASE_URL` | Frontend build-time API origin; leave blank for same-origin/reverse-proxy setups |
| `VITE_API_PROXY_TARGET` | Local Vite development proxy target |

For a separately hosted frontend, set `VITE_API_BASE_URL` to the API origin (for example, `https://api.example.com`, with no trailing slash) when building the frontend. Set the backend's `CORS_ORIGINS` to the exact frontend origin. Do not use wildcard origins with credentialed requests.

Never commit `.env` files, secrets, database credentials, private keys or patient data.

## Database migrations

The Alembic configuration is in `backend/alembic.ini`. The migration environment reads `DATABASE_URL` through application settings. For a production-like database, set the production environment variables and run:

```bash
cd VitaNex-HMS-clean/backend
alembic upgrade head
```

Production startup intentionally does not create tables or seed demo data. Apply migrations and provision accounts/data through a reviewed administrative process before starting the API. Back up the database before applying schema changes.

## Tests and validation

The repository includes backend smoke-test scripts, not a complete automated acceptance suite. Run the frontend type-check/build with `npm ci` followed by `npm run build`. Run Python syntax validation from `backend/` with `python -m compileall -q app alembic`. Exercise authentication, role permissions and each module against a disposable test database before release.

## Deployment notes

Deploy the backend as an ASGI service using:

```bash
uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
```

Run from the `backend/` directory after installing `requirements.txt`. Set `ENVIRONMENT=production`, `SECRET_KEY`, `DATABASE_URL`, `HOSPITAL_TIMEZONE` and `CORS_ORIGINS` in the hosting provider's secret/environment settings. Configure the service health-check path as `/health`.

Build the frontend from `frontend/` using `npm ci && npm run build`, then publish `dist/` with a static host. Set `VITE_API_BASE_URL` at build time when the API has a separate origin. Configure SPA fallback/rewrite behavior so React Router routes return `index.html`.

These deployment instructions do not mean that the application is production-ready for healthcare operations.

## Pre-release security checklist

- Replace demo authentication and credentials with reviewed identity and access management.
- Review authorization on every API route, including object-level access boundaries.
- Add rate limiting, secure cookie/token storage strategy, session revocation and brute-force protection.
- Restrict CORS to the exact production frontend origin and enforce HTTPS.
- Protect backups, logs, uploads and database access; define retention and incident-response procedures.
- Complete privacy, regulatory and clinical-safety reviews applicable to the deployment jurisdiction.
- Never test using real patient information in an unapproved environment.

## License

No license is currently provided. All rights are reserved unless the project owner adds a license.
