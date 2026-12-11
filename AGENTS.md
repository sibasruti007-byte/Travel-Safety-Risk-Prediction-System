# AGENTS.md — Travel Safety Risk Prediction System

## Stack
- **Frontend:** React (Vite), React Router, Tailwind CSS, Framer Motion, Lucide Icons
- **Backend:** Node.js (ESM), Express, REST API, Zod validation, Helmet, CORS, Express Rate Limit
- **Database:** MongoDB (MongoDB Atlas) with Prisma ORM
- **Auth:** JWT in `httpOnly` cookies, `bcrypt`, roles `TRAVELER` and `ADMIN`
- **Email:** Brevo HTTP API (`POST https://api.brevo.com/v3/smtp/email`) — never SMTP
- **Deployment:** Vercel (frontend + Express API), MongoDB Atlas (database)

## Windows PowerShell Note
If PowerShell blocks `npm` (`npm.ps1` execution policy), run `npm.cmd` and `npx.cmd` (or run from Command Prompt / VS Code Tasks).

## Project Commands
- Install all dependencies: `npm.cmd run install:all`
- Run frontend + backend dev servers: `npm.cmd run dev`
- Backend dev only: `npm.cmd --prefix backend run dev`
- Frontend dev only: `npm.cmd --prefix frontend run dev`
- Run all tests: `npm.cmd test`
- Backend tests: `npm.cmd --prefix backend test`
- Frontend tests: `npm.cmd --prefix frontend test`
- Frontend production build: `npm.cmd --prefix frontend run build`
- Prisma validate & generate: `npm.cmd --prefix backend run prisma:validate` and `npm.cmd --prefix backend run prisma:generate`
- Prisma push / sync indexes: `npm.cmd --prefix backend run prisma:push`
- Prisma seed: `npm.cmd --prefix backend run seed`

## Core Rules & Conventions
1. **No Secrets / No Fake Data:** Never invent data, hardcode fake alerts, or commit `.env` files or API keys. Keep `.env.example` up to date.
2. **Honest Missing / Stale States:** If an external feed fails or is stale, always display `"Data unavailable"` or `"Stale"` (`UNKNOWN`), never `"Low"`.
3. **Explainable Rule-Based Risk Engine Only:** All risk scoring rules live in `backend/src/config/riskRules.js`. Always return `"Why this score?"` factors. Never claim to use AI or machine learning.
4. **Missing Data Never Lowers Score:** Re-normalize category weights across known categories only; if all categories are `UNKNOWN`, overall score is `null` and level is `UNKNOWN`. Any `HIGH` category forces overall level to at least `HIGH`.
5. **Verified Data Sources & Provenance:** Every alert and risk card must show its source name, official link, and last-updated timestamp.
   - Weather/Forecast: Open-Meteo (`api.open-meteo.com`, `geocoding-api.open-meteo.com`)
   - Disasters: GDACS (`gdacs.org/gdacsapi`) + USGS Earthquakes (`earthquake.usgs.gov/fdsnws/event/1`)
   - Political/Safety: US State Dept (`cadataapi.state.gov`) with tested ISO-to-tag mapping (`backend/src/config/countryCodeMap.js`)
   - Health: WHO Disease Outbreak News (`who.int/api/news/diseaseoutbreaknews`)
   - ReliefWeb: optional only if `RELIEFWEB_APPNAME` is configured
6. **Design System Consistency (Airport Wayfinding):**
   - Light theme by default: background `#F7F9F8`, flat white surfaces `#FFFFFF`, ink `#14213D`, signage yellow `#FFC629`, route blue `#1D5FBF`.
   - One typeface only: `Overpass` across headings and body text, with large heavy headings.
   - Left-aligned grid, crisp `4px` corners, flat surfaces, and hairline borders — **no** dark navy panels, gradients, glows, glassmorphism, pill badges, soft shadows, grids of identical cards, per-section fade-ins, arrows in button text, or developer jargon.
   - Risk colors (Green `Low`, Amber `Moderate`, Red `High`, Grey `Unknown` / `Not available yet`) are reserved **only** for risk levels — **always with both an icon and a text label**, inside crisp `4px`-corner tags (never pill badges).
   - Landing page uses one motion only: departure board rows flipping into place on first load, respecting `prefers-reduced-motion`.
   - Mobile-first with zero horizontal scrolling at `375px`.
   - Always include the advisory disclaimer reminding travelers to confirm with official authorities.
7. **Security & Validation:** Validate all request bodies/params/queries with Zod, enforce server-side `requireAuth` and `requireRole` checks, keep JWT in `httpOnly` cookies, and protect `/api/jobs/run` with `CRON_SECRET`.
8. **Phased Delivery:** Build one phase at a time. After each phase, run tests, verify desktop and `375px` mobile UI in the browser, commit, report what works and what doesn't, and wait for approval.
