# Architecture & Engineering Decisions (`DECISIONS.md`)

## 1. Why JWT in `httpOnly` Cookies (Instead of `localStorage`)

- **Decision:** Store the signed JWT inside an `httpOnly` cookie (`token`) rather than returning it in JSON for `localStorage`.
- **Reasoning:** Any third-party script or XSS vulnerability can read `localStorage` and exfiltrate tokens. `httpOnly` cookies cannot be accessed by browser JavaScript (`document.cookie`).
- **Trade-off & Mitigation:** Cookies can be sent automatically on cross-site requests (CSRF). We mitigate this via strict CORS (`origin: CLIENT_URL`, `credentials: true`) and `SameSite` flags (`lax` in local dev, `none` + `secure: true` over HTTPS when deploying Vercel frontend + Render backend on separate origins).

## 2. Why This Spaced-Repetition Formula

- **Decision:** Discrete intervals `[1, 3, 7, 21]` days driven by initial confidence (`1–5`), review outcome (`easy`, `hard`, `forgot`), and `revisionHistory` guardrails—isolated in `server/src/services/spacedRepetitionService.js`.
- **Reasoning:** Algorithms like SuperMemo SM-2 use floating-point ease factors that feel opaque to students. Discrete buckets match our product spec directly while still adapting intelligently:
  - High initial confidence (`4–5`) skips day-1 noise and starts at `7` days.
  - Low-confidence problems (`<= 2`) with no prior `easy` review are capped at `3` days on their first `easy` so students don't prematurely push weak patterns out to 7+ days.
  - Two consecutive `hard` ratings step backward one interval bucket; `forgot` resets to `1` day.
- **Testability:** Pure functions accepting `now = new Date()` allow deterministic Jest unit tests without database mocking.

## 3. Database Schema & Indexing Choices

- **Embedded `revisionHistory`:** Each problem accumulates roughly 4–20 revision entries over time—far below MongoDB's 16MB document limit. Embedding history inside `Problem` returns problem details and history in one read and keeps deletes clean without cascading joins.
- **Compound Indexes (ESR Rule):** All primary queries filter by `userId` first, so compound indexes lead with `userId: 1`:
  - `{ userId: 1, nextRevisionAt: 1 }` for Today's Revisions (`$lte: endOfDayUTC`)
  - `{ userId: 1, difficulty: 1, platform: 1 }` and `{ userId: 1, topics: 1 }` for filtered library queries and topic aggregations
  - `{ userId: 1, createdAt: -1 }` for newest-first pagination
- **Privacy on Public Profiles:** `GET /api/v1/public/profile/:username` runs `statsService.getUserStats()` and strictly returns aggregate counts/charts—never `email`, `notes`, or individual problem links—and returns `404` when `isPublicProfile` is `false` to prevent username enumeration.

## 4. Context API vs. Redux Toolkit

- **Decision:** React Context API (`AuthContext`, `ThemeContext`) instead of Redux Toolkit.
- **Reasoning:** Only user session state and dark mode are shared globally across routes; page data (due queue, filtered problem list, dashboard metrics) belongs to individual pages. Context API keeps bundle size smaller and avoids unnecessary boilerplate.
