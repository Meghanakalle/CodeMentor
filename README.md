# CodeMentor

> A guided AI debugging workspace that helps learners understand *why* code fails using progressive hints, persistent session history, and concept-matched practice questions—instead of handing over copy-paste answers immediately.

**Live UI Preview (GitHub Pages):** [https://meghanakalle.github.io/CodeMentor/](https://meghanakalle.github.io/CodeMentor/)  
*(Note: The static GitHub Pages preview renders the frontend workspace. Full API persistence and AI analysis require running the Django backend locally or on a host allowed to reach AWS RDS MySQL on port `3306`.)*

---

## Overview

CodeMentor pairs a **React + Vite** frontend with a **Django 4.2** REST backend, **AWS RDS MySQL** persistence (via `pymysql`), and the **Google Gemini API** to deliver structured root-cause analysis, progressive hint reveals, helpfulness feedback tracking, persistent session history, Markdown study-note exports, and AI-generated practice questions[cite: 1, 2].

## Architecture & Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Frontend** | React + Vite (`frontend/`, port `5173`) | 4-tab guided workspace (`Submission`, `Explanation`, `Practice`, `History`), API client in `src/api/client.js`, and `.md` session export in `src/utils/exportSession.js` |
| **Backend** | Django 4.2.30 (`backend/`, port `8000`) | REST endpoints under `/api/sessions/`, CORS handling via `django-cors-headers`, input validation, and structured LLM orchestration |
| **Database** | AWS RDS MySQL (`team-2`) | Cloud persistence for `debug_sessions` and `practice_questions`, accessed via `pymysql` to avoid Windows DLL/AppLocker restrictions |
| **AI Service** | Google Gemini API (`GEMINI_MODEL`) | Returns validated JSON analysis (`errors`, `hints`, `corrected_code`, `concept`) and 3 practice questions per session[cite: 1, 2] |

---

## Key Features

* **Guided Explanations & Progressive Disclosure:** Displays root-cause summaries (with frontend fallbacks to `concept` and `errors` when `summary` is omitted) while keeping hints and suggested fixes hidden until explicitly revealed.
* **Practice Question Generation:** Generates and persists 3 concept- and difficulty-matched practice questions per session (`POST /api/sessions/<id>/practice/`), each with independent hint and sample-answer toggles.
* **Session History & Zero-Recompute Reloads:** Lists saved debugging sessions from AWS RDS with search, language, and error-category filtering. Reopening a session or returning via **Back to History** loads stored analyses and practice sets without re-invoking Gemini.
* **Copy & Export Study Notes:** Includes one-click copy for suggested fixes and Markdown (`.md`) session exports via `frontend/src/utils/exportSession.js`.
* **Feedback, Validation & Safety:**
  * Tracks **Helpful / Needs Work** feedback (`PATCH /api/sessions/<id>/`).
  * Rejects empty/malformed inputs with `400` / user-friendly validation messages.
  * Renders HTML and `<script>` snippets literally (no unsafe HTML injection).
  * Surfaces transient Gemini `502`/`503` errors cleanly, with an additive retry/backoff helper (`llm_retry.py`) and readiness probe (`health.py`)[cite: 1, 2].

---

## Project Structure

```text
CodeMentor/
├── backend/
│   ├── config/                  # Django settings (CORS, DB, URLs, PyMySQL hook)
│   ├── scripts/
│   │   └── audit_rds.py         # Read-only ORM script to verify RDS counts & keys
│   ├── sessions_api/            # Models, serializers, views, URLs, Gemini service
│   │   ├── health.py            # DB & Gemini readiness helper
│   │   └── llm_retry.py         # Exponential backoff helper (429/502/503)
│   ├── manage.py                # Django CLI entrypoint
│   └── .env.example             # Placeholder backend env template
├── frontend/
│   ├── src/
│   │   ├── api/client.js        # Fetch wrappers for backend REST endpoints
│   │   ├── utils/
│   │   │   └── exportSession.js # Markdown export & download helper
│   │   └── App.jsx              # 4-tab workspace, normalization & UI guards
│   ├── .env.example             # Placeholder frontend env template
│   ├── vite.config.js           # Vite config (base: '/CodeMentor/' for Pages)
│   └── package.json
├── .github/workflows/           # GitHub Pages frontend deployment workflow
├── .gitignore
├── README.md
├── DECISIONS.MD                 # Architectural & engineering trade-offs
└── EVALUATION.MD                # QA test matrix, edge cases & limitations
```[cite: 1, 2]

---

## Running Locally

### Prerequisites
* Python 3.10+
* Node.js 18+ and npm
* Local `.env` files created from `backend/.env.example` and `frontend/.env.example` (never commit real `.env` files)

### 1. Run the Backend (Django + PyMySQL)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate      # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
pip install pymysql
python manage.py migrate
python manage.py runserver
