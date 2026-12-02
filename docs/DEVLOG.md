# BusRide Frontend — Developer Engineering Log (`DEVLOG.md`)

This log explains **everything built so far**, why each architectural choice was made, and how the pieces connect so any developer joining the project can understand the codebase in minutes.

---

## Phase 0 — Foundations

### 1. Monorepo Architecture (`busride/frontend/`)
We use a **pnpm workspace** separating shared domain packages from the Next.js application so future surfaces (e.g., a native React Native driver app later) can reuse types, API hooks, i18n, and mocks cleanly.

| Path | Responsibility |
| :--- | :--- |
| `apps/web` | Unified **Next.js 14 App Router** web app using route groups `(marketing)`, `(school)`, `(parent)`, `(platform)`, and `(auth)` so all web surfaces share one origin, dev server, and MSW worker. |
| `packages/config` | Shared strict `tsconfig`, Tailwind CSS Orange & White preset (`tailwind.preset.ts`), and canonical `screens-registry.ts`. |
| `packages/i18n` | `react-i18next` setup (`en` full; `pcm`, `ha`, `yo`, `ig` stubbed) + `Intl` helpers (`NGN`, `Africa/Lagos`, relative ping freshness). |
| `packages/api-client` | Typed REST client (`apiFetch`), `fetch`-based SSE stream reader (`subscribeLiveFleetStream`, `subscribeTripStream`), environment config (`appEnv`), and TanStack Query hooks. |
| `packages/mocks` | MSW v2 browser & Node handlers, seeded `@faker-js/faker` generator, IndexedDB persistence (`db.ts`), 5-second Live Bus Simulator (`simulator.ts`), `pricing.mock.json`, and `permissions.mock.json`. |
| `packages/ui` | BusRide Orange & White design tokens (`tokens.css`), RBAC (`AuthProvider`, `useCan`, `<Can>`), primitives, `MaskedField`, `ConfirmDialog`, `DataGrid`, `LiveMap`, `Charts`, `AdminShell`, `ParentShell`, `ScreenStateBoundary`, and `DevPanel`. |
| `docs/` | `openapi.yaml` (backend contract), `screens.xlsx` (generated checklist), and this `DEVLOG.md`. |

---

### 2. Visual System: BusRide Orange & White (`packages/ui/src/styles/tokens.css`)
* **Light Theme:** Warm alabaster canvas (`#FFFBF7`) with crisp pure white cards (`#FFFFFF`), hairline warm borders, deep charcoal ink (`#171412`), and signature **BusRide Orange** (`#F97316` primary, `#EA580C` AA hover).
* **Dark Theme:** Slate-obsidian (`#0E1015` / `#161922`) toggled via `.dark` class on `<html>`.
* **Safety Semantics (Never overridden by brand orange):**
  * `on_time` → Emerald green + check icon
  * `delayed` → Amber gold + clock icon
  * `silent` / `stale` → Crimson / Slate + wifi-off / alert icon (automatically marked `stale` after 2 minutes without a ping)
  * `completed` → Sky blue + flag icon
* **School Branding Override:** `ParentShell` accepts `schoolBrandHsl` and sets `--school-brand-hsl` on `[data-school-brand]` so each school's parent view can tint primary accents dynamically.

---

### 3. Swappable Backend Seam (`packages/api-client` + `packages/mocks`)
1. **`appEnv` (`packages/api-client/src/env.ts`)** reads:
   * `NEXT_PUBLIC_USE_MOCKS` (default `true`)
   * `NEXT_PUBLIC_API_BASE_URL`
   * `NEXT_PUBLIC_MAP_TILE_URL` (default OpenStreetMap raster tiles)
   * `NEXT_PUBLIC_DEFAULT_LOCALE` (`en`) & `NEXT_PUBLIC_CURRENCY` (`NGN`)
2. **`AppProviders` (`apps/web/src/components/providers.tsx`)** dynamically imports `@busride/mocks/browser` and starts the MSW Service Worker (`/mockServiceWorker.js`) **only** when `NEXT_PUBLIC_USE_MOCKS !== "false"`.
3. **SSE Streaming (`packages/api-client/src/sse.ts`)**: Uses `fetch` + `ReadableStream` rather than native `EventSource` so MSW v2 streams 5-second bus updates reliably in development and swaps seamlessly to a real SSE endpoint in production.
4. **IndexedDB Persistence (`packages/mocks/src/db.ts`)**: Seeded volumes (5 schools, 24 buses, 24 drivers, 12 attendants, 18 routes w/ 6–12 stops, 600 students, 800 guardians, 90 days of trips, 30 incidents, 40 tickets, 60 invoices, 200 audit logs, 320 notifications) are persisted to IndexedDB (`busride-mock-db`). Use **Reset Mock Database** in the Developer Controls panel to re-seed at any time.

---

### 4. RBAC & Security Controls (`packages/ui/src/auth/rbac.tsx`)
* Permissions use `resource:action` strings defined in `packages/mocks/src/data/permissions.mock.json`.
* `useCan("billing:refund")` and `<Can permission="billing:refund">` control UI visibility/actions.
* `<RouteGuard permission="...">` blocks unauthorized access and renders `<NoPermissionState />`.
* **PII Masking (`MaskedField`)**: Phone numbers and addresses render masked by default. Clicking **Reveal** logs a `pii.revealed` audit event to `POST /v1/audit/reveal`.
* **Dangerous Actions (`ConfirmDialog`)**: Supports `typePhrase="SUSPEND"` typed confirmation and `requireReason` mandatory justification input, always displaying `"This action is recorded in the audit log."`.

---

### 5. Key Phase 0 Components & How to Test Them
* **Open `/`** (`apps/web/src/app/page.tsx`): Phase 0 hub showing live mock counts, active session, and links to every surface preview.
* **Open `/kitchen-sink`** (`apps/web/src/app/kitchen-sink/page.tsx`): Interactive testbed featuring:
  * **600-row virtualized `DataGrid`** (auto-virtualizes above 500 rows, search, sorting, column toggles, bulk select, CSV export, and live PII Reveal).
  * **`LiveMap`** dynamically importing `maplibre-gl` with rotated bus heading markers, route polylines, stops, clustering support (>30 buses), and live 5-second SSE telemetry.
  * **Recharts** (`AreaTrendChart`, `BarMetricChart`) + **`Stepper`**, **`Drawer`**, **`ConfirmDialog`**, and **4-state tabs**.
* **Floating `Developer Controls` (`DevPanel`)**:
  * Switch between all 12 demo accounts across Platform, School, and Parent roles.
  * Force any screen into `Normal`, `Loading`, `Empty`, `Error`, or `403 Blocked` via `<ScreenStateBoundary>`.
  * Trigger live simulator edge cases: **Delay a bus**, **Make bus silent**, **Stale GPS (>2m)**, **End trip early**, or **Recover all**.

---

### 6. Phase 0 Verification & Notes for Phase 2
* **TypeScript (`corepack pnpm typecheck`):** Passed cleanly across all 6 workspace packages (`@busride/config`, `@busride/i18n`, `@busride/api-client`, `@busride/mocks`, `@busride/ui`, `@busride/web`).
* **Production Build (`corepack pnpm build`):** Compiled and prerendered all 12 Phase 0 routes (`/` Hub, `/kitchen-sink`, `/login`, `/verify-otp`, `/403`, `/maintenance`, `/_not-found`, `/school/overview`, `/p/home`, `/platform/overview`).
* **Generated Artifacts:** `apps/web/public/mockServiceWorker.js` initialized; `docs/screens.xlsx` generated with 91 screen rows from `packages/config/src/screens-registry.ts`.
* **ESLint note:** Root workspace uses ESLint 9, while Next 14's built-in `next lint` passes ESLint 8 flags (`useEslintrc`, `extensions`). To run clean linting later, align ESLint 8 for `next lint` or configure ESLint 9 flat config directly.
* **Parent PWA `<200 KB` note for Phase 2:** Currently `@busride/ui`'s barrel (`index.ts`) exports `Charts` (Recharts) and `DataGrid` alongside `AuthProvider` and `ParentShell`, bringing initial route JS to ~317 KB. In Phase 2, import `ParentShell`/`AuthProvider` from lean subpath exports and lazy-load `DevPanel` + `LiveMap` so `/p/*` stays under 200 KB gzipped.

