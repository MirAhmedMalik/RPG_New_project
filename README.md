# StudyVerse

**StudyVerse** is a gamified study web app: sign in, run focus timers, earn **XP**, keep **streaks**, fight **exam bosses**, unlock **achievements**, climb **leaderboards**, join **study rooms**, and use an **AI coach** for motivation and quizzes. Auth and game data live in **Supabase**; optional **AI** runs through **Flask** using the official **`openai` Python package** against **Groq by default** (fast Llama-class models) or **OpenAI** if you prefer. The API key stays in **`backend/.env`** only — never in the browser or `frontend/.env`.

---

## Screenshots

*Shown with sample data.*

### Step 1: Sign up

![Sign up](screenshots/01-signup.png)

### Step 2: Log in

![Log in](screenshots/02-login.png)

### Step 3: Dashboard: timer, boss and tasks

![Dashboard: timer, boss and tasks](screenshots/03-dashboard.png)

### Step 4: AI coach

![AI coach](screenshots/04-coach.png)

### Step 5: Leaderboard

![Leaderboard](screenshots/05-leaderboard.png)

### Step 6: Study rooms

![Study rooms](screenshots/06-rooms.png)

---

## What this project does (architecture)

```text
┌─────────────────────────────────────────────────────────────┐
│  Browser (React + Vite + Tailwind + Framer Motion)          │
│  • Auth: Supabase Auth (email/password, anon key only)      │
│  • Data: profiles, tasks, sessions, bosses, rooms, etc.     │
│  • Dev: `/api/*` proxied to Flask on localhost:5000          │
└───────────────┬─────────────────────────────┬───────────────┘
                │                             │
                ▼                             ▼
     ┌──────────────────────┐     ┌──────────────────────┐
     │  Supabase (Postgres) │     │  Flask (Python)      │
     │  • RLS on tables     │     │  • Health checks     │
     │  • RPC: sessions,    │     │  • AI: motivation +  │
     │    leaderboard,      │     │    quiz (LLM API)    │
     │    achievements      │     │  • Service role for │
     └──────────────────────┘     │    admin health only  │
                                  └──────────────────────┘
```

| Layer | Technology | Responsibility |
|--------|------------|----------------|
| **Frontend** | React 19, Vite 8, Tailwind v4, React Router, Framer Motion, `@supabase/supabase-js` | UI, routing, calling Supabase as the logged-in user, calling `/api/*` for Flask |
| **Backend** | Flask 3, `flask-cors`, `python-dotenv`, `openai` (HTTP client for Groq/OpenAI), `supabase-py` | `/api/health`, `/api/supabase/health`, `/api/ai/*` (motivation + quiz) |
| **Database & auth** | Supabase (PostgreSQL + Auth + optional Realtime) | Users, profiles, XP, streaks, tasks, study sessions, bosses, coins, achievements, study rooms |

**Important security rule:** only the **anon** Supabase key belongs in `frontend/.env`. The **service role** key and **LLM API** key belong in `backend/.env` only.

---

## Features (by build phase)

| Phase | What you get |
|-------|----------------|
| **1 – Foundation** | Email sign-up/sign-in, protected routes, dark “premium” UI, particles |
| **2 – RPG core** | Study timer (presets + pause), XP (2/min), levels, streaks (UTC day), tasks, session history; SQL + RPC `complete_study_session` |
| **3 – Bosses** | Seeded exam bosses, HP damage = XP per session, coin rewards, boss rotation; extends the same RPC |
| **4 – Social / UI** | Leaderboard RPC, achievements + `sync_user_achievements`, study rooms + members, display name, app shell + lazy routes |
| **5 – AI** | Coach page: motivational blurbs + MCQ quizzes via **Groq** (default) or **OpenAI** through Flask |

---

## Repository layout

| Path | Purpose |
|------|---------|
| `frontend/` | Vite React app (`npm run dev`, `npm run build`) |
| `backend/` | Flask API (`python app.py` from this folder) |
| `supabase/migrations/` | SQL files you run in the Supabase SQL Editor (in order) |
| `StudyVerse_Phase1.jsx` | Legacy single-file demo; **not** used by the main app |

---

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended) and npm  
- [Python](https://www.python.org/) 3.10+ and `pip`  
- A [Supabase](https://supabase.com) account (free tier is fine)  
- (Optional, for AI) a [Groq](https://console.groq.com/) API key (`gsk_...`, recommended) or an [OpenAI](https://platform.openai.com/) key (`sk-...`)  

---

## How to run the project (step by step)

### 1. Create and configure Supabase

1. Create a new **Supabase project** and wait until it is ready.
2. **Authentication → Providers → Email**  
   - Turn **Email** **on** (if it is off, the app shows “Email logins are disabled”).  
   - For local testing, you can turn **off** “Confirm email” so you are not blocked by rate limits on confirmation mail.
3. **Authentication → URL configuration**  
   - Add **Site URL** (and redirect if asked): `http://localhost:5173`  
   - Add your production URL when you deploy.

### 2. Run database migrations (order matters)

In Supabase: **SQL Editor** → open each file from this repo and run **once**, **in this order**:

1. `supabase/migrations/20260511000000_phase2_rpg.sql`  
2. `supabase/migrations/20260512000000_phase3_boss.sql`  
3. `supabase/migrations/20260513000000_phase4_social.sql`  

If a trigger name conflicts with something you already created, adjust or drop the old object first.

**Optional – live room rosters:** **Database → Replication** (or Publications) → enable **`study_room_members`** for Realtime.

### 3. Configure and run the frontend

```bash
cd frontend
copy .env.example .env
# Edit .env: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from Supabase → Settings → API
npm install
npm run dev
```

Open **http://localhost:5173** — you should see login/signup.

**Production note:** if the API is on another origin, set `VITE_API_URL` in `frontend/.env` to that origin (no trailing slash). Leave it empty in development so Vite’s proxy sends `/api` to Flask on port 5000.

### 4. Configure and run the backend

```bash
cd backend
copy .env.example .env
# Edit .env — see table below
python -m pip install -r requirements.txt
python app.py
```

Flask listens on **port 5000** by default so the Vite dev server can proxy `/api` to it.

#### AI Coach — Groq (recommended)

1. In [Groq Console → API Keys](https://console.groq.com/keys), create a key (starts with **`gsk_`**).
2. In `backend/.env` set at least:
   - `OPENAI_API_KEY=gsk_...` (the StudyVerse backend reuses this variable name for any OpenAI-compatible provider).
   - Optionally `OPENAI_BASE_URL=https://api.groq.com/openai/v1` — if you omit it, the server **infers Groq** whenever the key starts with `gsk_`.
   - Optionally `AI_MODEL=...` — if unset, the default for Groq is **`llama-3.3-70b-versatile`**. Check Groq’s docs for current model IDs if one is retired.
3. Restart `python app.py`. Open **Coach** in the app; `GET /api/ai/status` should show `"llm_configured": true` and `"provider": "groq"`.

**OpenAI instead:** use an `sk-...` key, **do not** set `OPENAI_BASE_URL` (or point it only at OpenAI), and set `AI_MODEL` (default server-side is `gpt-4o-mini` when not using Groq).

**Never commit `backend/.env`.** Use `backend/.env.example` only as a template with placeholders.

### 5. Quick smoke test

1. **Sign up** → **Dashboard**: timer, stats, boss, tasks.  
2. Complete a session **≥ 60 seconds** to earn XP and hit the boss.  
3. **Leaderboard / Achievements / Rooms / Coach** from the nav (bottom bar on small screens).  
4. **Coach** returns AI text when `OPENAI_API_KEY` is set in `backend/.env`, Flask is running, and the key is valid for the chosen provider (Groq: `gsk_...` infers the Groq base URL automatically).

---

## Environment variables

### `frontend/.env` (from `frontend/.env.example`)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | Yes | Project URL from Supabase **Settings → API** |
| `VITE_SUPABASE_ANON_KEY` | Yes | **anon public** key (safe in the browser) |
| `VITE_API_URL` | No | Full backend origin in production, e.g. `https://api.yoursite.com` |

### `backend/.env` (from `backend/.env.example`)

| Variable | Required | Description |
|----------|----------|-------------|
| `SUPABASE_URL` | For `/api/supabase/health` | Same project URL as above |
| `SUPABASE_SERVICE_ROLE_KEY` | For health route | **Service role** secret — server only |
| `FRONTEND_ORIGINS` | Yes for CORS | e.g. `http://localhost:5173` — comma-separated if several |
| `OPENAI_API_KEY` | For AI Coach | Server only. Groq: `gsk_...`. OpenAI: `sk-...`. Variable name is historical; value is whichever provider you use. |
| `OPENAI_BASE_URL` | Optional | Groq: `https://api.groq.com/openai/v1` (inferred for `gsk_` keys if omitted). OpenAI: leave unset for the default OpenAI host. |
| `AI_MODEL` | No | Groq default `llama-3.3-70b-versatile`; OpenAI default `gpt-4o-mini` when not using Groq. |
| `PORT` | No | Default `5000` |

---

## NPM and Python scripts

| Command | Where | Purpose |
|---------|-------|---------|
| `npm run dev` | `frontend/` | Dev server + HMR |
| `npm run build` | `frontend/` | Production build to `frontend/dist/` |
| `npm run preview` | `frontend/` | Preview production build locally |
| `npm run lint` | `frontend/` | ESLint |
| `python app.py` | `backend/` | Run API (load `.env` from `backend/` automatically) |

---

## Troubleshooting (short)

| Symptom | Likely fix |
|---------|------------|
| “Email logins are disabled” | Supabase → enable **Email** provider (not the same as “disable confirmation”). |
| “Email rate limit exceeded” | Turn off email confirmation for dev, or wait, or use magic link sparingly. |
| “Database / relation / schema cache” errors | Run migrations **2 → 3 → 4** in order in the SQL editor. |
| Coach / health always failing | Start Flask from **`backend`**, check `FRONTEND_ORIGINS`, and in dev keep `VITE_API_URL` empty so `/api` proxies to port **5000**. |
| Coach “401” / invalid API key | Regenerate the key in Groq or OpenAI; ensure no extra spaces in `.env`. For Groq, key must start with `gsk_`. |
| Quiz generation errors on Groq | Try another `AI_MODEL` from Groq’s model list; some models differ in JSON-mode behavior. |
| Boss / XP not updating | Ensure Phase 2+3 SQL ran; complete a session of at least **60 seconds**. |

---

## License

Add a `LICENSE` file if you plan to open-source this repo; none is included by default.
