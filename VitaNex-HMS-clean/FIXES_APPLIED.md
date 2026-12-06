# VitaNex HMS — Fixes Applied

This document summarizes the changes applied during the code review.

## Frontend
- Fixed the missing `Link` import in the appointments page.
- Added a shared Axios-style compatibility layer to the existing fetch API client so legacy pages compile while retaining shared token/error handling.
- Mapped legacy page requests to the backend's actual route names for reports, staff, OPD, settings, and radiology.
- Added frontend response normalization for departments, staff, inventory, settings, audit logs, EMR, radiology, and patient names.
- Mapped EMR form fields to the backend's clinical record schema.
- Fixed doctor user IDs used by OPD/radiology forms and selected a matching radiology catalog test.
- Made the departments form send the required department code and correct location field.
- Disabled automatic administrator login. Demo shortcuts and prefilled demo credentials are only shown in Vite development mode.
- Added Vite's client type declarations so TypeScript recognizes `import.meta.env`.

## Backend and security
- Removed the hard-coded JWT secret fallback. Development uses a generated ephemeral secret; production refuses to start without `SECRET_KEY`.
- Removed wildcard CORS origin while credentials are enabled.
- Restricted role switching to an authenticated `super_admin`.
- Limited automatic schema creation and demo-data seeding to non-production environments. Production deployments must run migrations and provision users/data explicitly.
- Added a protected, paginated list endpoint for recent EMR records.
- Added an authenticated, role-restricted inventory-item creation endpoint with generated item codes and numeric validation.
- Updated the initial Alembic migration so a fresh database can be initialized from the application's declared schema.
- Updated the backend smoke test to authenticate before using the restricted role-switching endpoint.

## Validation
- TypeScript check: passed (`npx tsc --noEmit`).
- Python syntax check: passed (`python -m compileall -q app alembic`).
- Backend smoke test: passed (`python test_api.py`).
- Additional API smoke tests: EMR list, inventory list, settings, audit logs, and radiology requests returned HTTP 200; unauthenticated role switching returned HTTP 401.
- Fresh SQLite migration test: passed; 37 tables created.

## Environment limitation
The Linux build runner could not complete the Vite bundle because the supplied `node_modules` tree lacked Rollup's Linux optional binary (`@rollup/rollup-linux-x64-gnu`). TypeScript checking passed. The project archive intentionally excludes `node_modules`; run `npm ci` in `frontend/` on the target machine, then `npm run build`.

## Production checklist
- Set `ENVIRONMENT=production`, `SECRET_KEY` to a securely generated random value, and `DATABASE_URL`.
- Run `alembic upgrade head` from `backend/` before starting the application.
- Provision named user accounts and change/remove all demo credentials; do not expose the development seed database.
- Configure trusted frontend origins in `backend/app/core/config.py` before deployment.
- Complete clinical, billing, privacy, and role-permission testing before using real patient data.


## Theme toggle update
- Improved the navbar light/dark mode toggle with a visible mode label on wider screens.
- Added accessible state via `aria-pressed`, a descriptive action label, and keyboard-visible focus styling.
- Theme preference continues to persist in `localStorage` through `ThemeContext`.
- Set the browser color scheme to follow the selected theme for native controls and scrollbars.
