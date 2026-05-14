# SquadTrust

A campus service marketplace connecting students with informal vendors, powered by an AI Trust Score that combines star ratings with NLP sentiment analysis to surface trustworthy vendors and flag fake reviews.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — express-session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + express-session (session-based auth)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec in `lib/api-spec/`)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite, Wouter routing, TanStack Query, shadcn/ui
- Trust scoring: `sentiment` npm package (AFINN-based NLP)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/api-client-react/src/generated/` — generated hooks + Zod schemas (do not edit)
- `lib/api-client-react/src/custom-fetch.ts` — shared fetch wrapper (includes `credentials: "include"` for session cookies)
- `artifacts/api-server/src/` — Express backend
  - `routes/` — all route handlers (auth, vendors, services, jobs, reviews, payments, marketplace)
  - `trust-engine.ts` — AI Trust Score calculation
  - `squad-api.ts` — Squad payment API integration
- `artifacts/squadtrust/src/` — React frontend
  - `pages/` — marketplace, login, register, service-detail, vendor-profile, dashboards
  - `components/trust-score.tsx` — TrustScore badge component
  - `components/sentiment-badge.tsx` — Sentiment score display
  - `hooks/use-auth.tsx` — AuthProvider + useAuth hook
- `lib/db/src/schema.ts` — Drizzle ORM schema (source of truth for DB)

## Architecture decisions

- **Contract-first API**: OpenAPI spec drives codegen for both React Query hooks and Zod validators; the server uses the same Zod schemas for request validation.
- **Trust Score formula**: 60% normalized star rating (0–10) + 40% normalized sentiment (−1→1 mapped to 0→10). Anomaly detection: `sentiment < −0.5 AND rating = 5` → review flagged and excluded from score.
- **Escrow flow**: Student pays → funds held in escrow (Squad API) → student marks job complete → funds released to vendor. Protects both parties.
- **Session auth**: `express-session` with `SESSION_SECRET`. All API calls include `credentials: "include"` so cookies travel with every request through the proxy.
- **No direct port access**: All traffic goes through the shared Replit proxy at `localhost:80`. API at `/api/*`, frontend at `/`.

## Product

- **Marketplace** — browse all services ranked by AI Trust Score; filter by category; see featured top-trusted vendors
- **Service booking** — book a service which creates a job and initiates Squad escrow payment
- **Student dashboard** — track jobs (pending/escrow/completed), mark complete to release funds, leave reviews
- **Vendor dashboard** — view trust score, active jobs, manage services, see recent reviews with sentiment badges
- **Trust Score** — AI-computed per vendor; flagged reviews shown with warning but excluded from score calculation
- **Review system** — star rating + text comment → sentiment scored via NLP → updates vendor trust score

## Demo credentials

- Student: `amaka@uniben.edu` / `password123`
- Vendor: `chidi@uniben.edu` / `password123`

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec changes before editing frontend code.
- `pnpm --filter @workspace/db run push` pushes schema to dev DB; never run against production without review.
- The `sentiment` package emits an esbuild warning about glob patterns — this is harmless and expected.
- Squad API (`SQUAD_SECRET_KEY` env var) is optional; mock payment links are used when it's not set.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
