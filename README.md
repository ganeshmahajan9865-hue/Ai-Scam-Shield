# ScamShield – AI-Powered Digital Security Platform

A privacy-first web platform for analyzing suspicious messages, website links, emails, and job/prize offers.

## Project Structure

- [frontend/](frontend/) – React (Vite + Tailwind CSS) application
  - `src/components/`: `Sidebar`, `Header`, `Tabs`, `InputBox`, `ResultCard`, `Reasons`, `Actions`, `History`, `Learn`
  - `src/utils/analyzer.js`: Client-side threat pattern and link inspection engine
- [backend/](backend/) – Python FastAPI backend ([main.py](backend/main.py), [requirements.txt](backend/requirements.txt))
- [.env.example](.env.example) – Environment variable template (copy to `.env` for local keys; `.env` is gitignored)

## Local Setup

### 1. Run the frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

### 2. Activate the Python virtual environment & run the backend (optional)

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn backend.main:app --reload --port 8000
```
