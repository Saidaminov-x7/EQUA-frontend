# EQUA frontend

React, Vite and TypeScript client for EQUA Personal OS. It reuses the existing authentication, layout, UI kit and administration screens while providing personal goals, projects, tasks, habits, calendar, ideas, time tracking and analytics.

## Local development

1. Install Node.js 20+ and pnpm 9+.
2. Copy `.env.example` to `.env` and set `VITE_EQUA_LOCAL_API_URL` to the local EQUA backend origin.
3. Run `pnpm install --frozen-lockfile`.
4. Run `pnpm dev`.

Vite proxies `/api/backend` to the local backend. In Vercel, the rewrite in `vercel.json` must point to the new EQUA Railway service before deployment. Do not expose backend secrets through `VITE_*` variables.

## Checks

- `npm run build`
- `npm run lint`
- `npm run test`
