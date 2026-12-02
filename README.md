# BusRide Frontend

Orange & White live school bus tracking web platform built with **Next.js 14 (App Router)**, **TypeScript (strict)**, **Tailwind CSS**, **Radix / shadcn-style UI**, **TanStack Query & Table**, **MapLibre GL**, **Recharts**, **i18next**, and **MSW v2**.

## Quick Start

```bash
# 1. Install dependencies (via Corepack pnpm)
corepack pnpm install

# 2. Run the Next.js dev server
corepack pnpm dev
```

Open `http://localhost:3000` (Phase 0 Hub) or `http://localhost:3000/kitchen-sink`.

## Scripts

| Command | Description |
| :--- | :--- |
| `corepack pnpm dev` | Start Next.js development server on port 3000 |
| `corepack pnpm build` | Production build check |
| `corepack pnpm typecheck` | Run TypeScript strict type-checking across all packages |
| `corepack pnpm lint` | Run ESLint / Next lint |
| `corepack pnpm test` | Run Vitest unit & integration tests |
| `corepack pnpm docs:screens` | Regenerate `docs/screens.xlsx` from `packages/config/src/screens-registry.ts` |

## Environment Variables

Copy `.env.example` to `apps/web/.env.local` if customizing defaults:

- `NEXT_PUBLIC_USE_MOCKS=true` — set to `false` to disable MSW and call `NEXT_PUBLIC_API_BASE_URL`.
- `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000`
- `NEXT_PUBLIC_MAP_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png`
- `NEXT_PUBLIC_DEFAULT_LOCALE=en` (`en`, `pcm`, `ha`, `yo`, `ig`)
- `NEXT_PUBLIC_CURRENCY=NGN`

## Demo Accounts (Mock Login / Dev Panel)

All roles are available in `/login` and the bottom-right **Developer Controls** panel:
- **Platform Admin:** `kola@busride.ng` (`super_admin`), `sadiq.ops@busride.ng` (`ops_admin`), `ifeoma.support@busride.ng` (`support_agent`), `adeola.finance@busride.ng` (`finance_admin`), `chisom.cms@busride.ng` (`content_editor`)
- **School Admin:** `owner@lekki-heights.edu.ng` (`school_owner`), `transport@lekki-heights.edu.ng` (`transport_head`), `viewer@lekki-heights.edu.ng` (`school_viewer`)
- **Parent PWA:** `usr_guardian_1` (`guardian`)

## How to Add a New Screen

1. Add the page under `apps/web/src/app/(surface)/...` wrapped in `AdminShell`/`ParentShell`, `<RouteGuard permission="...">`, and `<ScreenStateBoundary>`.
2. Register the route in `packages/config/src/screens-registry.ts` and run `corepack pnpm docs:screens`.
3. Document any new endpoints in `docs/openapi.yaml` and update `docs/DEVLOG.md`.
