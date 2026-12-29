# Architectural & Engineering Decisions

## 1. MySQL Driver: `pymysql` Over Native C Connector
- **Context:** Windows AppLocker / DLL restrictions interfered with native database client binaries during local hackathon setup.
- **Decision:** Use `pymysql` as the MySQL adapter for Django 4.2 against AWS RDS (`team-2`).
- **Trade-off:** Slightly different runtime setup notes for contributors, but reliable connectivity in restricted Windows environments without altering ORM models.

## 2. Middleware Ordering for CORS
- **Context:** Browser preflight and cross-origin requests between Vite (`http://localhost:5173`) and Django (`http://127.0.0.1:8000`) failed when CORS middleware was absent or misordered.
- **Decision:** Place `corsheaders.middleware.CorsMiddleware` ahead of `CommonMiddleware` and restrict allowed origins to local dev hosts.
- **Trade-off:** Explicit origin maintenance per environment.

## 3. Frontend Normalization & Defensive ID Guards
- **Context:** Generating practice questions or reloading sessions could trigger `POST /api/sessions/undefined/practice/` (404) if a response shape differed or state was overwritten.
- **Decision:** Normalize session payloads (`normalizeSession`), preserve `id` during merges, and disable practice/feedback actions when `currentSession?.id` is missing.
- **Trade-off:** Extra defensive checks in `frontend/src/App.jsx`, but prevents broken follow-up requests.

## 4. Analysis Schema Resilience (Summary Fallback)
- **Context:** Stored Gemini `analysis` objects in RDS contained `hints`, `errors`, `concept`, and `corrected_code` without a top-level `summary` key, causing `"No summary available."` in the UI.
- **Decision:** Derive display summaries in `buildSummaryText` from `summary` → `concept` + first error text → `root_cause` → fallback string.
- **Trade-off:** Keeps backend storage untouched while making UI rendering tolerant of schema variation.

## 5. Read-Only Operational Auditing (`scripts/audit_rds.py`)
- **Context:** MySQL Workbench result tabs occasionally displayed `0 records` for multi-statement batches even when Django ORM showed active rows.
- **Decision:** Add a standalone read-only audit script under `backend/scripts/audit_rds.py` (with `sys.path` setup for `config.settings`) to verify counts, language distribution, and `analysis` keys.
- **Trade-off:** One extra utility script to maintain; much faster verification during demos.

## 6. Secrets & Repository Hygiene
- **Context:** A Gemini API key appeared in earlier terminal output during debugging.
- **Decision:** Exclude `.env`, virtual environments, and `node_modules` via `.gitignore`, and require key rotation before final public push.