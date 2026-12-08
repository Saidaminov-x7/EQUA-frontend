# EQUA Frontend

Private web application for EQUA Personal OS.

## Stack
- Next.js App Router
- React + TypeScript
- Tailwind CSS 4

## Local development
```powershell
npm install
npm run dev
```

Open http://localhost:3000.

## Product scope
EQUA is a private long-term personal workspace for goals, tasks, projects, habits, ideas, education, knowledge, calendar and analytics. RU/EN interface is required.

## Deployment architecture
Browser → Vercel Next.js BFF → Railway API → Railway PostgreSQL.

The browser must never receive database credentials or backend-only secrets. Configure server-side API access with environment variables.

## Design constraint
The dashboard is a structural first pass based on the agreed reference characteristics (dark sidebar, light workspace, search/actions header, rounded metric and analytics cards). The original reference image must be used for pixel-level comparison before claiming exact visual parity.