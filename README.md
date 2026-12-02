# RevisitIt — Spaced-Repetition Coding Problem Tracker

> **Stop solving DSA problems once and forgetting them.** RevisitIt schedules revisions at increasing intervals (`1, 3, 7, 21` days), adapts to your confidence and revision history, and surfaces weak topics before interviews.

---

## Problem Statement

Students preparing for technical interviews often grind hundreds of problems on LeetCode, Codeforces, or GeeksforGeeks—only to blank out on the exact same pattern two weeks later. Spreadsheets don't remind you *when* to review or adapt when a problem still feels shaky.

**RevisitIt** solves this by pairing a personal DSA problem log (with Markdown notes) with a unit-tested spaced-repetition engine and topic-weakness analytics.

---

## Key Features

- **Cookie-Based JWT Authentication:** Register, login, logout, and protected routes using `httpOnly` JWT cookies and `bcrypt` password hashing.
- **Spaced-Repetition Engine (`[1, 3, 7, 21]` days):** Computes initial and follow-up revision dates from confidence (`1–5`), outcome (`easy`, `hard`, `forgot`), and revision history.
- **Today's Revisions Queue:** Daily due list sorted oldest-first with one-click **Forgot (1d)**, **Hard**, and **Easy** rescheduling plus daily streak tracking.
- **Problem Library:** Debounced search, filtering by topic/difficulty/platform, pagination, Markdown notes with live preview, and full revision history.
- **Bulk Import:** Upload `.csv` or `.json` sheets (validated batch import up to 200 problems).
- **Analytics Dashboard:** Daily streak, topic-wise weakness bar chart, problems added per week, and revision completion rate powered by MongoDB aggregations and Recharts.
- **Opt-In Public Profile (`/u/:username`):** Shareable stats-only profile page (never exposes private notes, links, or emails).
- **Responsive + Dark Mode:** Mobile-first Tailwind CSS layout with persistent light/dark theme toggle.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), React Router v6, Context API, Tailwind CSS, Axios, Recharts, `react-markdown` |
| Backend | Node.js, Express.js, Joi validation, Helmet, CORS, `express-rate-limit` |
| Database | MongoDB + Mongoose (compound indexes + aggregation pipelines) |
| Auth & Security | JWT in `httpOnly` cookies, `bcryptjs` password hashing |
| Testing & Tooling | Jest, Supertest, `mongodb-memory-server`, ESLint, `dotenv` |
| Deployment | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

---

## Architecture Diagram

```mermaid
flowchart LR
  User["Browser (React + Vite)"] -->|Axios withCredentials: true| API["Express API (/api/v1)"]
  subgraph Middleware
    API --> Sec["Helmet + CORS + Rate Limiter"]
    Sec --> Val["Joi Validate + JWT Protect"]
  end
  Val --> Ctrl["Controllers"]
  Ctrl --> SR["spacedRepetitionService (Pure JS)"]
  Ctrl --> Stats["statsService (Aggregations)"]
  Ctrl --> Imp["importService (CSV/JSON)"]
  Ctrl --> DB[("MongoDB Atlas")]
  Stats --> DB
```

---

## API Endpoints (`/api/v1`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | No | Server health check |
| `POST` | `/auth/register` | No | Register user & set `httpOnly` JWT cookie |
| `POST` | `/auth/login` | No | Login user & set `httpOnly` JWT cookie |
| `POST` | `/auth/logout` | No | Clear JWT cookie |
| `GET` | `/auth/me` | Yes | Fetch authenticated user profile |
| `PATCH` | `/auth/me` | Yes | Update name, username, or `isPublicProfile` |
| `GET` | `/problems` | Yes | Search (`q`), filter (`topic`, `difficulty`, `platform`), paginate |
| `POST` | `/problems` | Yes | Create problem & schedule initial revision |
| `GET` | `/problems/due` | Yes | List problems due today (`nextRevisionAt <= endOfDayUTC`) |
| `POST` | `/problems/import` | Yes | Bulk import validated CSV or JSON problems |
| `GET` | `/problems/:id` | Yes | Fetch single problem (owner-scoped) |
| `PATCH` | `/problems/:id` | Yes | Update problem details or Markdown notes |
| `DELETE` | `/problems/:id` | Yes | Delete problem |
| `POST` | `/problems/:id/revise` | Yes | Record `easy` / `hard` / `forgot`, reschedule, update streak |
| `GET` | `/dashboard/stats` | Yes | Streak, topic weakness, weekly counts, completion rate |
| `GET` | `/public/profile/:username` | No | Stats-only public profile if `isPublicProfile === true` |

---

## Local Setup

### Prerequisites
- Node.js LTS (v18+ or v20+)
- MongoDB (local instance or MongoDB Atlas connection string)

### 1. Backend (`/server`)
```bash
cd server
cp .env.example .env
# Edit .env with your MONGODB_URI and a strong JWT_SECRET
npm install
npm run seed    # Optional: creates demo@revisitit.dev / DemoPass123!
npm run dev     # Starts API on http://localhost:5000
```

### 2. Frontend (`/client`)
```bash
cd client
cp .env.example .env
npm install
npm run dev     # Starts React app on http://localhost:5173
```

### 3. Run Automated Tests
```bash
cd server
npm test        # Runs Jest + Supertest against mongodb-memory-server
```

---

## Deployment Guide (Vercel + Render + MongoDB Atlas)

1. **MongoDB Atlas:** Create a free M0 cluster, add a database user, allow network access (`0.0.0.0/0` for Render dynamic IPs), and copy the `MONGODB_URI`.
2. **Render (Backend):** Connect your GitHub repo using the root `render.yaml` Blueprint (or create a Web Service with Root Directory `server`, Build `npm install`, Start `npm start`). Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL=https://your-app.vercel.app`.
3. **Vercel (Frontend):** Import the repo with Root Directory `client` (`client/vercel.json` handles SPA routing). Set `VITE_API_URL=https://your-render-service.onrender.com/api/v1`.

---

## Screenshots

- `[Placeholder: Today's Revisions Queue — Light & Dark Mode]`
- `[Placeholder: Problem Library with Search, Filters & Markdown Notes]`
- `[Placeholder: Analytics Dashboard — Topic Weakness & Weekly Chart]`
- `[Placeholder: Opt-in Public Profile (/u/demo_coder)]`

---

## What I Learned

- **Security beyond login:** Combining `httpOnly` cookies (`SameSite=None; Secure` in cross-origin prod), Joi `stripUnknown: true`, regex escaping on search inputs, and owner-scoped queries (`{ _id, userId }`) to prevent IDOR.
- **Testable architecture:** Isolating pure spaced-repetition math in `spacedRepetitionService.js` with injected `now` timestamps makes Jest unit tests fast and deterministic.
- **Database performance:** Designing compound indexes with the ESR rule (`userId` first) and pushing analytics work into MongoDB `$match` → `$unwind` → `$group` pipelines.
