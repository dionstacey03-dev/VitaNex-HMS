# VitaNex HMS

**Smart Hospital Management System** — *Smarter Care. Connected Health.*

VitaNex HMS is a full-stack hospital management application with a React + TypeScript frontend and a FastAPI backend. The project includes workflows for patient records, appointments, staff and departments, electronic medical records, OPD queues, inpatient beds and admissions, emergency cases, laboratory, pharmacy, radiology, billing, inventory, reports, notifications, settings, and audit logs.

> **Important — demonstration software:** This repository is provided for learning, development, and demonstration. It is not certified or validated for clinical use. Do not use it to make medical decisions or store real patient information. The included development seed account and sample records are not suitable for production. Before any real deployment, complete a security, privacy, clinical-safety, and regulatory review.

## Repository layout

```text
VitaNex-HMS/
├── backend/
│   ├── alembic/             # Database migrations
│   ├── app/
│   │   ├── api/             # FastAPI route modules
│   │   ├── core/            # Configuration, database, security, seed data
│   │   ├── models/          # SQLAlchemy models
│   │   └── schemas/         # Pydantic schemas
│   ├── requirements.txt
│   └── run.py
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── vite.config.ts
├── .env.example
├── .gitignore
└── README.md
```

## Requirements

- Python 3.10+
- Node.js 18+
- npm

## Run locally

### 1. Backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

```powershell
# Windows PowerShell
.venv\Scripts\Activate.ps1
```

```bash
# macOS / Linux
source .venv/bin/activate
```

Install dependencies and start the API:

```bash
pip install -r requirements.txt
python run.py
```

The API runs at `http://127.0.0.1:8000`. Interactive API documentation is available at `http://127.0.0.1:8000/docs`.

On first startup in development mode, the backend creates the local SQLite database and seeds demonstration data. The demo login is `admin` / `vitanex123`. **Change or disable this demo credential before exposing the application to any network.** The generated local database is intentionally excluded from Git.

### 2. Frontend

Open a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Vite serves the frontend at `http://localhost:5173` and proxies `/api` requests to the local backend.

To create a production frontend build:

```bash
npm run build
```

## Configuration

The backend reads configuration from environment variables. Copy `.env.example` to `backend/.env` (or export the variables in your shell) and set values appropriate for your environment.

- `ENVIRONMENT`: `development` or `production`
- `SECRET_KEY`: required in production; generate a unique, high-entropy value
- `DATABASE_URL`: SQLAlchemy database URL; defaults to a local SQLite file
- `HOSPITAL_TIMEZONE`: timezone used by the application configuration

Never commit `.env` files, credentials, production database URLs, private keys, or real patient data.

## Database migrations

Alembic configuration and the initial migration are in `backend/alembic/`. Review the migration and configure the target database before applying migrations in a deployment environment.

## Tests

The backend includes manual API smoke-test scripts in `backend/test_api.py` and `backend/test_direct.py`. They expect the development seed data and demo credentials. Run them from the `backend` directory after installing dependencies and starting/configuring the application. These scripts are smoke checks, not a comprehensive automated test suite.

## Security and privacy checklist

Before production use:

- Replace the demo authentication flow and credentials with a reviewed identity and access-management design.
- Configure a unique production `SECRET_KEY` and a secured production database.
- Restrict CORS to the exact trusted frontend origins.
- Remove or protect development seed accounts and sample data.
- Add HTTPS, backups, monitoring, rate limiting, and security logging.
- Review authorization for every API route and test role-based access boundaries.
- Complete applicable healthcare privacy, data-protection, and regulatory assessments.

## License

No license is currently provided. All rights are reserved unless a license is added by the project owner.
