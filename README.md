# SafeWay — Travel Safety Risk Prediction System

> **Advisory Disclaimer:** Risk scores and alerts are advisory summaries compiled from public sources using transparent rule-based scoring and weather forecasts. Always confirm conditions with official national authorities before traveling.

## Running Locally in VS Code

1. **Install all dependencies** (root, backend, frontend):
   ```powershell
   npm.cmd install
   npm.cmd run install:all
   ```
   *(Use `npm.cmd` / `npx.cmd` in Windows PowerShell if `npm.ps1` script execution is disabled, or run via VS Code Tasks: `Terminal -> Run Build Task`.)*

2. **Configure environment variables**:
   - Copy `.env.example` values into `backend/.env` and `frontend/.env`.
   - Keys you need to obtain:
     - `DATABASE_URL`: Create a free MongoDB database on [MongoDB Atlas](https://cloud.mongodb.com) (M0 free tier) and paste the `mongodb+srv://...` connection string (include a database name such as `/safeway`).
     - `JWT_SECRET` & `CRON_SECRET`: Any strong random 32+ character strings.
     - `BREVO_API_KEY` & verified `EMAIL_FROM_ADDRESS`: From [Brevo](https://app.brevo.com) (SMTP & API -> API Keys) for password reset and email alerts.

3. **Generate Prisma client, apply schema, and seed demo data**:
   ```powershell
   npm.cmd --prefix backend run prisma:generate
   npm.cmd --prefix backend exec prisma db push
   npm.cmd --prefix backend run seed
   ```

4. **Start both servers in VS Code**:
   - Run `npm.cmd run dev` (or press `Ctrl+Shift+B` in VS Code to run **Run Full Stack (API + Frontend)**).
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:4000/api/health`

5. **Run all tests**:
   ```powershell
   npm.cmd test
   ```

## Deploying to Vercel + MongoDB Atlas

- **Single Vercel Project (Vercel Services, Beta):** Import the repository root into Vercel; `./vercel.json` builds both `frontend` (Vite SPA) and `backend` (Express at `src/index.js`) under one origin (`/api/*` -> backend, `/*` -> frontend).
- **Environment Variables in Vercel:** Set `DATABASE_URL` (from MongoDB Atlas), `JWT_SECRET`, `CRON_SECRET`, `FRONTEND_URL`, `BREVO_API_KEY`, `EMAIL_FROM_ADDRESS`, and `EMAIL_FROM_NAME`.
- **Database Schema & Indexes:** Run `npm.cmd --prefix backend run prisma:push` and `npm.cmd --prefix backend run seed` against your MongoDB `DATABASE_URL`.

## Seeded Demo Accounts (Created by `seed.js`)
- **Demo Traveler:** `traveler@demo.safeway.dev` / `DemoTraveler123!`
- **Demo Admin:** `admin@demo.safeway.dev` / `DemoAdmin123!`
