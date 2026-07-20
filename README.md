# PMS Backend (TypeScript)

Express + Supabase API for Hotel PMS Front Office.

## Setup

1. Install deps: `npm install`
2. Ensure `.env` has:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `PORT=5001` (5000 is often taken by macOS AirPlay)
3. **Create tables** — open Supabase Dashboard → SQL Editor → paste and run:
   [`sql/front-office-schema.sql`](sql/front-office-schema.sql)
4. Start: `npm run dev` → http://localhost:5001

## Scripts

- `npm run dev` — tsx watch
- `npm run build` — compile to `dist/`
- `npm start` — run compiled server

## API

Base: `/api/front-office`

Examples:

- `GET /dashboard`
- `GET|POST /reservations`
- `POST /reservations/:id/check-in`
- `GET /rooms/status`
- `GET /masters/room-types`
- `GET /reports/occupancy`
