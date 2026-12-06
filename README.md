# ScamShield – AI-Powered Digital Security Platform

A privacy-first web platform for analyzing suspicious messages, website links, emails, and job/prize offers.

## Project Structure

- [frontend/](frontend/) – Static UI ([index.html](frontend/index.html), [styles.css](frontend/styles.css), [app.js](frontend/app.js))
- [backend/](backend/) – Python FastAPI backend ([main.py](backend/main.py), [requirements.txt](backend/requirements.txt))
- [.env.example](.env.example) – Environment variable template (copy to `.env` for local keys; `.env` is gitignored)

## Local Setup

### 1. Activate the Python virtual environment

```powershell
.\.venv\Scripts\Activate.ps1
```

### 2. Run the frontend

Serve [frontend/](frontend/) with any static file server:

```powershell
python -m http.server 8080 --directory frontend
```

### 3. Run the backend (optional)

```powershell
uvicorn backend.main:app --reload --port 8000
```
