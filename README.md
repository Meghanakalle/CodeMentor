# CodeMentor

CodeMentor is a guided AI debugging workspace built for a hackathon demo. It pairs a React + Vite frontend with a Django 4.2 REST backend, AWS RDS MySQL persistence (`pymysql`), and the Google Gemini API to provide structured root-cause analysis, progressive hints, feedback tracking, persistent session history, and practice questions.

## Architecture & Tech Stack

* **Frontend:** React + Vite (`frontend/`, served at `http://localhost:5173`), API client in `src/api/client.js`, guided views for Submission, Explanation, Practice, and History.
* **Backend:** Django 4.2.30 (`backend/`, served at `http://127.0.0.1:8000`) with `django-cors-headers` and `sessions_api` REST endpoints.
* **Database:** AWS RDS MySQL (`team-2`) accessed via `pymysql` to avoid Windows DLL/AppLocker restrictions, storing `debug_sessions` and `practice_questions`.
* **LLM Service:** Google Gemini API (`GEMINI_MODEL`, e.g., `gemini-3.5-flash-lite` or `gemini-flash-lite-latest`), returning structured analysis (`errors`, `hints`, `corrected_code`, `concept`).

## Features

* **Guided Explanations:** Displays root-cause summaries (with frontend fallbacks to `concept` and `errors` when `summary` is omitted) while keeping hints and suggested fixes hidden until revealed.
* **Session History & Navigation:** Lists saved debugging sessions from RDS, supports returning from an open explanation via **Back to History**, and reloads saved analyses and practice sets without re-invoking Gemini.
* **Practice Question Generation:** Generates and persists practice questions per session (`POST /api/sessions/<id>/practice/`).
* **Feedback & Validation:** Tracks helpful/needs-work feedback (`PATCH /api/sessions/<id>/`), handles empty/malformed inputs with `400`/validation messages, renders HTML/script snippets literally, and surfaces transient Gemini `503`/`502` errors cleanly.

## Project Structure

```text
team2-main/
├── backend/
│   ├── config/          # Django settings (CORS, DB, URLs)
│   ├── sessions_api/    # Models, views, LLM integration
│   ├── manage.py
│   └── .env             # Local secrets (gitignored)
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   └── App.jsx
│   └── package.json
├── .gitignore
├── README.md
├── DECISIONS.md
└── EVALUATION.md
