# Krikbuzz Live — Real-Time Cricket Match Centre with AI

Krikbuzz Live is a full-stack, real-time cricket match centre featuring live ball-by-ball simulation, sequence-replayed native WebSockets, next-over run predictions with automatic scoring, a live leaderboard, AI-moderated fan chat, and a grounded **Ask the Match** AI assistant.

## Architecture

- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS (`frontend/`)
- **Backend:** Python FastAPI + SQLAlchemy + Native WebSockets (`backend/`)
- **Database:** PostgreSQL / Supabase (SQLite fallback available for local dev & pytest)
- **Authentication:** JWT (`HS256`) + `bcrypt` password hashing with `fan` and `admin` roles
- **AI Integration:** Google Gemini API (`gemini-2.0-flash`) with grounded fallback engines for commentary, Q&A, and moderation

## Features

- **Continuous `demo` Match Simulator:** Generates a realistic cricket delivery every 3 seconds with legal-ball over progression, extras (wides, no-balls, byes, leg-byes), wickets, boundaries, innings transitions, and monotonic `seq`.
- **Sequence-Based WebSocket Replay:** Connect to `/ws?matchId=demo&since=0` to replay all missed deliveries in order before receiving live broadcasts with zero gaps or duplicates.
- **Next-Over Predictions & Leaderboard:** Fans predict `0-5`, `6-10`, or `11+` runs before an over starts. Exact matches earn **10 pts**, adjacent buckets earn **3 pts**. Duplicate predictions and duplicate scoring are prevented by DB constraints and idempotency checks.
- **Live Fan Chat with AI Moderation:** Rate-limited to **5 messages per 10 seconds** per user per match (`HTTP 429`). Abusive content is blocked with `HTTP 422` and logged for admin review.
- **Ask the Match AI:** Strictly grounded in stored PostgreSQL statistics. Never invents stats and explicitly states when requested information is unavailable.
- **Admin Dashboard:** Role-protected control room to start, pause, step, or reset the demo match and monitor users and chat moderation logs.

## API Contract

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service, database, simulator & AI health |
| `POST` | `/api/auth/signup` | Register a fan account and return JWT |
| `POST` | `/api/auth/login` | Authenticate user and return JWT |
| `GET` | `/api/matches` | List matches with innings, stats, and last 6 balls |
| `GET` | `/api/matches/{id}/balls?since={seq}` | Replay balls after sequence number |
| `POST` | `/api/matches/{id}/predictions` | Submit next-over run bucket prediction |
| `GET` | `/api/matches/{id}/leaderboard` | Ranked fan leaderboard |
| `GET` | `/api/matches/{id}/chat` | Recent approved fan chat messages |
| `POST` | `/api/matches/{id}/chat` | Send moderated chat message (`422` blocked, `429` rate limit) |
| `POST` | `/api/matches/{id}/ask` | Ask the Match AI grounded Q&A |
| `POST` | `/api/matches/{id}/simulate` | Admin-only simulator control (`start`, `pause`, `step`, `reset`) |
| `WS` | `/ws?matchId=demo&since=0` | Real-time ball stream with sequence replay |

## Local Development

### 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env with your PostgreSQL DATABASE_URL and optional GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
```

- Default Admin credentials (change in `.env` for production):
  - **Email:** `admin@krikbuzz.live`
  - **Password:** `AdminPass123!`
- Swagger Docs: `http://localhost:8000/docs`

### 2. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

### 3. Running Backend Tests

```powershell
cd backend
.\.venv\Scripts\pytest -v
```

## Deployment

### Database (Supabase PostgreSQL)
1. Create a Supabase project and copy the PostgreSQL connection string.
2. Set `DATABASE_URL` in Render (e.g., `postgresql+psycopg2://...`).

### Backend (Render)
- Use `backend/render.yaml` or create a Python Web Service with root dir `backend`.
- Build: `pip install -r requirements.txt`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Required env vars: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`, optional `GEMINI_API_KEY`.
- `SIMULATOR_ENABLED=true` ensures the `demo` match runs continuously in the cloud without keeping a local machine running.

### Frontend (Vercel)
- Import repository with root dir `frontend`.
- Set env vars:
  - `NEXT_PUBLIC_API_URL=https://your-render-service.onrender.com`
  - `NEXT_PUBLIC_WS_URL=wss://your-render-service.onrender.com`

## Feature Status

| Requirement | Status | Implementation |
| --- | --- | --- |
| M1 Auth & Roles (`fan`, `admin`) | Complete | JWT + `bcrypt` in `backend/app/auth.py` |
| M2 Live Feed & Scorecard | Complete | Continuous `demo` simulator (3s/ball), legal-ball overs |
| M3 Realtime & Reconnect Replay | Complete | `/ws?matchId=demo&since=<seq>`, 50-client test `< 1s` |
| M4 Over Predictions & Leaderboard | Complete | `0-5`, `6-10`, `11+`, locked on over start, `10/3/0` pts |
| M5 Fan Chat & Moderation | Complete | 5 msgs / 10s (`429`), abuse blocked (`422`) |
| M6 Grounded AI Commentary & Ask | Complete | Async ball commentary + DB-grounded Q&A |
| G2 AI Innings Summary | Complete | 3 grounded highlights broadcast on innings end |
| Bonus: Wicket Alerts, PWA, Voice | Complete | Browser Notification API, offline `/scorecard` SW, Voice Ask AI |

## AI Usage Log

- **Ball Commentary:** Asynchronous single-line broadcast commentary generated strictly from delivery data (non-blocking).
- **Ask the Match:** Computes a live PostgreSQL statistical snapshot (`compute_match_stats`) and constrains LLM/local engine strictly to stored facts (refuses unstored questions).
- **Chat Moderation:** Multi-layer moderation combining fast local safety rules + LLM classification, returning `HTTP 422` for blocked content.
- **Providers Supported:** Groq (`openai/gpt-oss-20b`), Google Gemini (`gemini-3.8-flash`), and OpenRouter, with deterministic DB-grounded fallbacks.

## Testing Log

- `pytest -v` (`backend/tests/`): **15 / 15 passed**, including `test_50_simultaneous_websocket_clients_receive_ball_under_1s`.
- `npx tsc --noEmit` & `npm run build` (`frontend/`): **0 errors** across all 14 routes.
