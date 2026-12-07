# BusRide Frontend — Developer Engineering Log (`DEVLOG.md`)

This log explains **everything built so far**, why each architectural choice was made, and how the pieces connect so any developer joining or taking over the project can understand the codebase quickly.

---

## Phase 0 — Foundations

### 1. Monorepo Architecture (`busride/frontend/`)
We use a **pnpm workspace** separating shared domain packages from the Next.js application so future surfaces (e.g., a mobile driver app later) can reuse types, API hooks, i18n, and mocks cleanly.

| Path | Responsibility |
| :--- | :--- |
| `apps/web` | Unified **Next.js 14 App Router** web app using route groups `(school)`, `(parent)`, `(platform)`, and `(auth)` so all web surfaces share one origin, dev server, and MSW worker. |
| `packages/config` | Shared strict `tsconfig`, Tailwind CSS Orange & White preset (`tailwind.preset.ts`), and canonical `screens-registry.ts`. |
| `packages/i18n` | `react-i18next` setup with full `207`-key parity across `en`, `pcm` (Pidgin), `ha` (Hausa), `yo` (Yorùbá), and `ig` (Igbo), `localStorage` persistence (`busride_locale`), and `Intl` helpers (`NGN`, `Africa/Lagos`, ping freshness). |
| `packages/api-client` | Typed REST client (`apiFetch`), `fetch`-based SSE stream reader (`subscribeLiveFleetStream`, `subscribeTripStream`), environment config (`appEnv`), and TanStack Query hooks (`useLiveBuses` 5s polling + instant mutation cache sync). |
| `packages/mocks` | MSW v2 browser & Node handlers, seeded `@faker-js/faker` generator, IndexedDB persistence (`db.ts`), 5-second Live Bus Simulator (`simulator.ts`), `pricing.mock.json`, and `permissions.mock.json`. |
| `packages/ui` | BusRide Orange & White design tokens (`tokens.css`), RBAC (`AuthProvider`, `useCan`, `<Can>`), primitives, `MaskedField`, `ConfirmDialog`, `DataGrid`, `LiveMap`, `Charts`, responsive `AdminShell` & `ParentShell`, `ScreenStateBoundary`, and `DevPanel`. |
| `docs/` | `openapi.yaml` (backend contract), `screens.xlsx` (generated checklist), and this `DEVLOG.md`. |

---

### 2. Visual System & Responsiveness (`packages/ui/src/styles/tokens.css`, `shells.tsx`)
* **Light Theme:** Warm alabaster canvas (`#FFFBF7`) with crisp white cards (`#FFFFFF`), hairline borders, deep charcoal ink (`#171412`), and signature **BusRide Orange** (`#F97316` primary, `#EA580C` AA hover).
* **Dark Theme:** Slate-obsidian (`#0E1015` / `#161922`) toggled via `.dark` class on `<html>` and persisted in `localStorage` (`busride_theme`).
* **Safety Semantics (Never overridden by brand orange):**
  * `on_time` → Emerald green + check icon
  * `delayed` → Amber gold + clock icon
  * `silent` / `stale` → Crimson / Slate + wifi-off / alert icon (automatically marked `stale` after 2 minutes without a ping)
  * `completed` → Sky blue + flag icon
* **Responsive Surfaces:**
  * `AdminShell`: Desktop-first persistent sidebar + responsive top bar, sliding drawer on mobile/tablet (`>=768px`).
  * `ParentShell`: Full-width mobile-first layout with 44px-touch bottom navigation on `< 768px`, transitioning to a full-width horizontal top navbar and multi-column desktop grid on `md`/`lg` screens (never trapped inside a narrow phone box on desktop).
  * `ParentShell` also accepts `schoolBrandHsl` (`--school-brand-hsl`) for per-school branding overrides.

---

### 3. Swappable Backend Seam (`packages/api-client` + `packages/mocks` + `/v1/[...path]`)
1. **`appEnv` (`packages/api-client/src/env.ts`)** reads:
   * `NEXT_PUBLIC_USE_MOCKS` (default `true`)
   * `NEXT_PUBLIC_API_BASE_URL`
   * `NEXT_PUBLIC_MAP_TILE_URL` (default OpenStreetMap raster tiles)
   * `NEXT_PUBLIC_DEFAULT_LOCALE` (`en`) & `NEXT_PUBLIC_CURRENCY` (`NGN`)
2. **Dual Mock Layer (Browser MSW + Next.js `/v1` Fallback):**
   * `AppProviders` (`apps/web/src/components/providers.tsx`) starts `@busride/mocks/browser` (`/mockServiceWorker.js`) and waits briefly for `serviceWorker.controller` when `NEXT_PUBLIC_USE_MOCKS !== "false"`.
   * `apps/web/src/app/v1/[...path]/route.ts` acts as a fast dynamic server fallback if any request reaches Next.js before Service Worker activation or on hard reload—returning `404` automatically when `NEXT_PUBLIC_USE_MOCKS=false`.
3. **Live Fleet Sync (`packages/api-client/src/hooks.ts`):**
   * `useLiveBuses()` polls `/v1/trips/live` every 5 seconds (`refetchInterval: 5000`), and `useSimulatorTrigger()` immediately updates the React Query cache (`setQueryData`) so simulated edge cases (`delay`, `silent`, `stale`, `early_end`, `recover`) reflect instantaneously across maps, badges, and stop timelines.
   * `packages/api-client/src/sse.ts` retains the `fetch` + `ReadableStream` SSE client for `/v1/trips/:id/stream` and `/v1/trips/live/stream`.
4. **IndexedDB Persistence (`packages/mocks/src/db.ts`):** Seeded volumes (5 schools, 24 buses, 24 drivers, 12 attendants, 18 routes w/ 6–12 stops, 600 students, 800 guardians, 90 days of trips, 30 incidents, 40 tickets, 60 invoices, 200 audit logs, 320 notifications) are persisted to IndexedDB (`busride-mock-db`). Use **Reset Data** in the bottom-right `Access` pill to re-seed at any time.

---

### 4. RBAC & Security Controls (`packages/ui/src/auth/rbac.tsx`)
* Permissions use `resource:action` strings defined in `packages/mocks/src/data/permissions.mock.json`.
* `useCan("billing:refund")` and `<Can permission="billing:refund">` control UI visibility/actions.
* `<RouteGuard permission="...">` blocks unauthorized access and renders `<NoPermissionState />`.
* **PII Masking (`MaskedField`)**: Phone numbers and addresses render masked by default. Clicking **Reveal** logs a `pii.revealed` audit event to `POST /v1/audit/reveal`.
* **Dangerous Actions (`ConfirmDialog`)**: Supports `typePhrase="SUSPEND"` typed confirmation and `requireReason` mandatory justification input, always displaying `"This action is recorded in the audit log."`.

---

### 5. Key Routes & How to Test Them
* **Homepage `/` (`apps/web/src/app/page.tsx`)**: Production BusRide landing page with live dispatch card, Schools & Parents portals, pricing (`pricing.mock.json`), language selector, and Light/Dark toggle.
* **Sign In `/login` (`apps/web/src/app/(auth)/login/page.tsx`)**: Phone OTP entry + Workspace Access role switcher across all 12 demo accounts.
* **Workspace Previews**: `/school/overview` (`AdminShell`), `/p/home` + `?tab=live` + `?tab=alerts` (`ParentShell`), and `/platform/overview` (`AdminShell`).
* **Component QA `/kitchen-sink` (`apps/web/src/app/kitchen-sink/page.tsx`)**: Internal component testbed featuring the 600-row virtualized `DataGrid`, `LiveMap`, Recharts, `Stepper`, `Drawer`, `ConfirmDialog`, and 4-state previews.
* **Floating `Access` Pill (`DevPanel`)**: Switch between all 12 demo accounts, force `Live / Loading / Empty / Error / 403` states via `<ScreenStateBoundary>`, trigger live fleet edge cases, switch theme/language, or reset mock data.

---

### 6. Phase 0 Verification & Notes for Upcoming Phases
* **TypeScript (`corepack pnpm typecheck`):** Passed cleanly across all 6 workspace packages (`@busride/config`, `@busride/i18n`, `@busride/api-client`, `@busride/mocks`, `@busride/ui`, `@busride/web`).
* **Production Build (`corepack pnpm build`):** Compiled and generated all 12 Phase 0 routes plus dynamic `/v1/[...path]`.
* **Generated Artifacts:** `apps/web/public/mockServiceWorker.js` initialized; `docs/screens.xlsx` generated with 91 screen rows from `packages/config/src/screens-registry.ts`.
* **ESLint note:** Root workspace uses ESLint 9, while Next 14's built-in `next lint` passes ESLint 8 flags (`useEslintrc`, `extensions`). Align ESLint 8 for `next lint` or configure ESLint 9 flat config directly when setting up CI linting.
* **Parent PWA `<200 KB` note for Phase 2:** Currently `@busride/ui`'s barrel (`index.ts`) exports `Charts` (Recharts) and `DataGrid` alongside `AuthProvider` and `ParentShell`, bringing initial route JS to ~329 KB. In Phase 2, import `ParentShell`/`AuthProvider` from lean subpath exports and lazy-load `DevPanel` + `LiveMap` so `/p/*` stays under 200 KB gzipped.

---

## Phase 1 — School Admin (17 Screens)

### 1. Shared Layout & RBAC Filtering
* **`SchoolAdminShell` (`apps/web/src/components/school-shell.tsx`)** wrapped automatically via `apps/web/src/app/(school)/school/layout.tsx` filters all 14 sidebar items by `useCan(permission)`:
  * **`school_owner`:** Full access to all 17 screens including Billing, School Settings, and Users & Roles.
  * **`transport_head`:** Full operational access (Live Monitor, Buses, Staff, Routes, Students + CSV Import, Trips/Replay, Attendance, Alerts, Announcements, Reports), without Billing/Settings/Users.
  * **`school_viewer`:** Read-only across operational views (write buttons hidden via `<Can>` and PII Reveal disabled).

### 2. Shared Mock Router (`packages/mocks/src/mock-router.ts`)
* Extracted all GET/POST/PATCH handlers into `mock-router.ts` so both MSW (`packages/mocks/src/handlers.ts`) and the Next.js `/v1/[...path]/route.ts` fallback share one CRUD + Trip Replay + Reports engine with zero duplication.

### 3. Implemented School Admin Routes (`/school/*`)
1. `/school/overview` — KPIs (active buses, on-time %, absences, open alerts), live map, clickable trips list
2. `/school/live` — Full map monitor, fleet search & status filters, next-stop ETA, delay flags, link to replay
3. `/school/buses` — Buses `DataGrid` + Add/Edit drawer (assign driver, attendant, route, capacity, status)
4. `/school/staff` — Drivers & Attendants tabs with masked PII (`MaskedField`) and compliance bars
5. `/school/routes` — Routes cards + Create Route modal
6. `/school/routes/[id]` — Interactive route map preview, drag-and-drop & keyboard stop reordering, time editing, student stop assignment
7. `/school/students` — 600+ row virtualized `DataGrid`, route/class/stop filters, Add Student modal, and 4-step **CSV Import Wizard** (`Stepper` upload → column map → validation → bulk import)
8. `/school/students/[id]` — Student profile, assigned bus/stop, masked guardian contacts, absence history, authorised pickup persons
9. `/school/trips` — 90-day trip archive with date/bus/route filters and boarding compliance
10. `/school/trips/[id]` — **Trip Replay** with Play/Pause/Restart, `1x`/`2x`/`4x` speed, scrub slider, live moving marker, event timeline, and Recharts speed chart
11. `/school/attendance` — Daily boarding status selector + Parent-reported absences acknowledgment
12. `/school/alerts` — SOS-pinned incident queue with Acknowledge, Resolve, and Dispatch Notes drawer
13. `/school/announcements` — Compose immediate or scheduled notices (all / route / class) + delivery stats
14. `/school/reports` — Weekly/Monthly toggle, Recharts trend & bar charts, CSV export & Print/PDF
15. `/school/billing` — Current plan from `pricing.mock.json`, payment method placeholder, invoices `DataGrid`
16. `/school/settings` — Profile, branding monogram & color picker, delay/geofence thresholds, default language
17. `/school/users` — Staff invites, role assignment, and typed `DISABLE` `ConfirmDialog`

### 4. Phase 1 Polish, UX & Localization Upgrades
* **5-Language Localization (`en`, `pcm`, `ha`, `yo`, `ig`)**: Wired `useTranslation()` and localized relative ping/date/currency formatters across all 17 School Admin screens (`552`+ balanced keys per locale) and marked all `sch-*` rows `translationsWired: true` in `screens-registry.ts`.
* **Live Monitor Top Selector**: Moved **Active Fleet** above `LiveMap` in `/school/live` so dispatchers can pick a bus first and scroll to inspect its route/telemetry.
* **Collapsible & Resizable Sidebar (`AdminShell`)**: Added desktop collapse toggle (`76px` compact icon rail) and drag-to-resize right-border handle (`200px–400px`) persisted in `localStorage`.
* **Theme-Aware Slim Scrollbars & Sticky Navbars**: Styled page and nested pill scrollbars across light/dark modes in `tokens.css`; used `overflow-x-clip` across page/shell containers so `sticky top-0` navbars stay pinned without horizontal mobile overflow at `360px`.
* **Confirmation Dialogs, Dismissible Toasts & Undo Flows**: Enabled toast `×` close buttons, added `ConfirmDialog` prompts + 6-second **Undo** action toasts (`showUndoToast`), and wired `DELETE` + `POST /v1/restore` snapshot recovery across buses, drivers/attendants, routes, route stops, students, announcements, and disabled users.

### 5. Phase 2 — Parent PWA (11 Screens) + Bundle Splitting & Offline Shell
* Built all 11 mobile-first Parent PWA screens (`360px`+ responsive, `>=44px` tap targets, per-school CSS branding `--school-brand-hsl`, 4-state UI boundaries, `RouteGuard` RBAC, and full 5-locale translations):
  1. `/p/t/[token]` — Tokenized no-login live tracking link landing (`trk_demo_amara`, `trk_demo_sibling`), PWA install banner, stale GPS indicator
  2. `/p/login` — Parent phone OTP sign-in with 45s resend cooldown and quick demo login
  3. `/p/home` — Multi-child live cards, ETAs, unread alert badge, and quick action grid
  4. `/p/track/[childId]` — Child switcher, lazy-loaded MapLibre live bus map, stop-by-stop timeline, stale/silent indicators
  5. `/p/history` — Trip history filtered by child and date
  6. `/p/alerts` — Chronological parent alerts feed with single-item and mark-all-read actions
  7. `/p/absence` — Multi-day absence form synced directly to `/school/attendance` plus recent history
  8. `/p/pickup` — Authorised pickup persons and shareable `/p/t/:token` links with Confirm + 6s Undo removal
  9. `/p/pass/[childId]` — SVG QR + rotating 4-digit OTP pass with live countdown and Regenerate action
  10. `/p/announcements` — School notices feed with modal reader
  11. `/p/settings` — Profile, linked children, language/theme switchers, notification channel & lead-time controls
* **PWA & Slim Bundle Strategy**: Added `apps/web/public/manifest.webmanifest` and `apps/web/public/sw-parent.js` (registered when `NEXT_PUBLIC_USE_MOCKS !== "true"` so MSW stays isolated), split `@busride/ui/parent-ui` & `@busride/ui/dev-panel` from heavy Recharts/DataGrid/MapLibre exports, and dynamically lazy-loaded `LiveMap` and `DevPanel`.
