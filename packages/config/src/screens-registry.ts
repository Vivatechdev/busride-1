export type SurfaceName =
  | "Shared"
  | "Platform Admin"
  | "School Admin"
  | "Parent PWA"
  | "Marketing";

export interface ScreenRegistryEntry {
  id: string;
  surface: SurfaceName;
  module: string;
  route: string;
  title: string;
  phase: string;
  built: boolean;
  fourStatesDone: boolean;
  responsiveChecked: boolean;
  accessibilityChecked: boolean;
  translationsWired: boolean;
  notes?: string;
}

export const SCREENS_REGISTRY: ScreenRegistryEntry[] = [
  // Shared
  {
    id: "shared-login",
    surface: "Shared",
    module: "Auth",
    route: "/login",
    title: "Login & Role Switcher",
    phase: "Phase 0",
    built: true,
    fourStatesDone: true,
    responsiveChecked: true,
    accessibilityChecked: true,
    translationsWired: true,
  },
  {
    id: "shared-otp",
    surface: "Shared",
    module: "Auth",
    route: "/verify-otp",
    title: "OTP Verification",
    phase: "Phase 0",
    built: true,
    fourStatesDone: true,
    responsiveChecked: true,
    accessibilityChecked: true,
    translationsWired: true,
  },
  {
    id: "shared-403",
    surface: "Shared",
    module: "Errors",
    route: "/403",
    title: "No Permission (403)",
    phase: "Phase 0",
    built: true,
    fourStatesDone: true,
    responsiveChecked: true,
    accessibilityChecked: true,
    translationsWired: true,
  },
  {
    id: "shared-maintenance",
    surface: "Shared",
    module: "System",
    route: "/maintenance",
    title: "Maintenance Page",
    phase: "Phase 0",
    built: true,
    fourStatesDone: true,
    responsiveChecked: true,
    accessibilityChecked: true,
    translationsWired: true,
  },
  {
    id: "shared-kitchen-sink",
    surface: "Shared",
    module: "Dev",
    route: "/kitchen-sink",
    title: "Component Kitchen Sink",
    phase: "Phase 0",
    built: true,
    fourStatesDone: true,
    responsiveChecked: true,
    accessibilityChecked: true,
    translationsWired: true,
  },

  // School Admin (17 screens - Phase 1)
  { id: "sch-overview", surface: "School Admin", module: "Operations", route: "/school/overview", title: "Overview", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-live", surface: "School Admin", module: "Operations", route: "/school/live", title: "Live trip monitor", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-buses", surface: "School Admin", module: "Fleet", route: "/school/buses", title: "Buses", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-staff", surface: "School Admin", module: "Fleet", route: "/school/staff", title: "Drivers & attendants", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-routes", surface: "School Admin", module: "Routes", route: "/school/routes", title: "Routes", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-route-edit", surface: "School Admin", module: "Routes", route: "/school/routes/[id]", title: "Route editor", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-students", surface: "School Admin", module: "Students", route: "/school/students", title: "Students", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-student-detail", surface: "School Admin", module: "Students", route: "/school/students/[id]", title: "Student detail", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-trips", surface: "School Admin", module: "Trips", route: "/school/trips", title: "Trip history", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-trip-replay", surface: "School Admin", module: "Trips", route: "/school/trips/[id]", title: "Trip replay", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-attendance", surface: "School Admin", module: "Attendance", route: "/school/attendance", title: "Attendance & absences", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-alerts", surface: "School Admin", module: "Safety", route: "/school/alerts", title: "Alerts & incidents", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-announcements", surface: "School Admin", module: "Comms", route: "/school/announcements", title: "Announcements", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-reports", surface: "School Admin", module: "Analytics", route: "/school/reports", title: "Reports", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-billing", surface: "School Admin", module: "Billing", route: "/school/billing", title: "Billing", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-settings", surface: "School Admin", module: "Settings", route: "/school/settings", title: "School settings", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "sch-users", surface: "School Admin", module: "Access", route: "/school/users", title: "Users & roles", phase: "Phase 1", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },

  // Parent PWA (11 screens - Phase 2)
  { id: "par-token", surface: "Parent PWA", module: "Tracking", route: "/p/t/[token]", title: "Tracking-link landing", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "par-login", surface: "Parent PWA", module: "Auth", route: "/p/login", title: "Login (OTP)", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "par-home", surface: "Parent PWA", module: "Home", route: "/p/home", title: "Home", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "par-track", surface: "Parent PWA", module: "Tracking", route: "/p/track/[childId]", title: "Live map", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "par-history", surface: "Parent PWA", module: "Trips", route: "/p/history", title: "Trip history", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "par-alerts", surface: "Parent PWA", module: "Alerts", route: "/p/alerts", title: "Alerts feed", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "par-absence", surface: "Parent PWA", module: "Attendance", route: "/p/absence", title: "Report absence", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "par-pickup", surface: "Parent PWA", module: "Pickup", route: "/p/pickup", title: "Pickup persons & share links", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "par-pass", surface: "Parent PWA", module: "Pickup", route: "/p/pass/[childId]", title: "Drop-off pass", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "par-announcements", surface: "Parent PWA", module: "Comms", route: "/p/announcements", title: "Announcements", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "par-settings", surface: "Parent PWA", module: "Settings", route: "/p/settings", title: "Settings", phase: "Phase 2", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },

  // Platform Admin (50 screens - Phase 3a, 3b, 3c)
  // 3a: Command center (3)
  { id: "plt-overview", surface: "Platform Admin", module: "Command center", route: "/platform/overview", title: "Global overview", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-live-map", surface: "Platform Admin", module: "Command center", route: "/platform/live-map", title: "Live map (all buses)", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-incidents", surface: "Platform Admin", module: "Command center", route: "/platform/incidents", title: "Incident feed", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3a: Tenants / schools (5)
  { id: "plt-schools", surface: "Platform Admin", module: "Tenants", route: "/platform/schools", title: "Schools list", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-schools-new", surface: "Platform Admin", module: "Tenants", route: "/platform/schools/new", title: "Create school", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-school-detail", surface: "Platform Admin", module: "Tenants", route: "/platform/schools/[id]", title: "School detail", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-school-import", surface: "Platform Admin", module: "Tenants", route: "/platform/schools/[id]/import", title: "Onboarding & import", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-schools-bulk", surface: "Platform Admin", module: "Tenants", route: "/platform/schools/bulk", title: "Bulk actions", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3a: Users & roles (5)
  { id: "plt-users", surface: "Platform Admin", module: "Users & roles", route: "/platform/users", title: "All users", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-user-detail", surface: "Platform Admin", module: "Users & roles", route: "/platform/users/[id]", title: "User detail", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-staff", surface: "Platform Admin", module: "Users & roles", route: "/platform/staff", title: "Staff accounts", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-roles", surface: "Platform Admin", module: "Users & roles", route: "/platform/roles", title: "Roles", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-role-editor", surface: "Platform Admin", module: "Users & roles", route: "/platform/roles/[id]", title: "Role permission editor", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3a: Data manager (6)
  { id: "plt-data-students", surface: "Platform Admin", module: "Data manager", route: "/platform/data/students", title: "Students", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-data-guardians", surface: "Platform Admin", module: "Data manager", route: "/platform/data/guardians", title: "Guardians", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-data-fleet", surface: "Platform Admin", module: "Data manager", route: "/platform/data/fleet", title: "Buses & drivers", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-data-routes", surface: "Platform Admin", module: "Data manager", route: "/platform/data/routes", title: "Routes & stops", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-data-trips", surface: "Platform Admin", module: "Data manager", route: "/platform/data/trips", title: "Trips & events", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-data-jobs", surface: "Platform Admin", module: "Data manager", route: "/platform/data/jobs", title: "Import / export / repair", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3a: Live operations (4)
  { id: "plt-ops-trips", surface: "Platform Admin", module: "Live operations", route: "/platform/ops/trips", title: "Active trips", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-ops-trip-control", surface: "Platform Admin", module: "Live operations", route: "/platform/ops/trips/[id]", title: "Trip control panel", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-ops-silent", surface: "Platform Admin", module: "Live operations", route: "/platform/ops/silent-buses", title: "Silent-bus queue", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-ops-broadcast", surface: "Platform Admin", module: "Live operations", route: "/platform/ops/broadcast", title: "Broadcast composer", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3b: Notifications & messaging (4)
  { id: "plt-notif-logs", surface: "Platform Admin", module: "Notifications", route: "/platform/notifications/logs", title: "Delivery logs", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-notif-templates", surface: "Platform Admin", module: "Notifications", route: "/platform/notifications/templates", title: "Templates", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-notif-routing", surface: "Platform Admin", module: "Notifications", route: "/platform/notifications/routing", title: "Routing rules", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-notif-providers", surface: "Platform Admin", module: "Notifications", route: "/platform/notifications/providers", title: "Providers", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3b: Billing & finance (5)
  { id: "plt-bill-plans", surface: "Platform Admin", module: "Billing & finance", route: "/platform/billing/plans", title: "Plans & pricing", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-bill-subs", surface: "Platform Admin", module: "Billing & finance", route: "/platform/billing/subscriptions", title: "Subscriptions", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-bill-invoices", surface: "Platform Admin", module: "Billing & finance", route: "/platform/billing/invoices", title: "Invoices & refunds", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-bill-coupons", surface: "Platform Admin", module: "Billing & finance", route: "/platform/billing/coupons", title: "Coupons & trials", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-bill-reports", surface: "Platform Admin", module: "Billing & finance", route: "/platform/billing/reports", title: "Revenue reports", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3b: Feature flags & config (3)
  { id: "plt-cfg-flags", surface: "Platform Admin", module: "Flags & config", route: "/platform/config/flags", title: "Feature flags", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-cfg-thresholds", surface: "Platform Admin", module: "Flags & config", route: "/platform/config/thresholds", title: "Thresholds & settings", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-cfg-maintenance", surface: "Platform Admin", module: "Flags & config", route: "/platform/config/maintenance", title: "Maintenance mode", phase: "Phase 3b", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3c: Site & content CMS (4)
  { id: "plt-cms-pages", surface: "Platform Admin", module: "Site CMS", route: "/platform/cms/pages", title: "Pages", phase: "Phase 3c", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-cms-page-edit", surface: "Platform Admin", module: "Site CMS", route: "/platform/cms/pages/[id]", title: "Page editor", phase: "Phase 3c", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-cms-translations", surface: "Platform Admin", module: "Site CMS", route: "/platform/cms/translations", title: "Translations", phase: "Phase 3c", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-cms-media", surface: "Platform Admin", module: "Site CMS", route: "/platform/cms/media", title: "Media library", phase: "Phase 3c", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3c: Support (3)
  { id: "plt-sup-tickets", surface: "Platform Admin", module: "Support", route: "/platform/support/tickets", title: "Tickets", phase: "Phase 3c", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-sup-ticket-detail", surface: "Platform Admin", module: "Support", route: "/platform/support/tickets/[id]", title: "Ticket detail", phase: "Phase 3c", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-sup-sandbox", surface: "Platform Admin", module: "Support", route: "/platform/support/sandbox", title: "Sandbox", phase: "Phase 3c", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3a: Platform health (4)
  { id: "plt-hlth-overview", surface: "Platform Admin", module: "Platform health", route: "/platform/health/overview", title: "System health", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-hlth-logs", surface: "Platform Admin", module: "Platform health", route: "/platform/health/logs", title: "Error logs", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-hlth-jobs", surface: "Platform Admin", module: "Platform health", route: "/platform/health/jobs", title: "Background jobs", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-hlth-devices", surface: "Platform Admin", module: "Platform health", route: "/platform/health/devices", title: "Devices & API usage", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  // 3a: Security & audit (4)
  { id: "plt-sec-audit", surface: "Platform Admin", module: "Security & audit", route: "/platform/security/audit-log", title: "Audit log", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-sec-sessions", surface: "Platform Admin", module: "Security & audit", route: "/platform/security/sessions", title: "Login & sessions", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-sec-keys", surface: "Platform Admin", module: "Security & audit", route: "/platform/security/api-keys", title: "API keys & webhooks", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "plt-sec-requests", surface: "Platform Admin", module: "Security & audit", route: "/platform/security/requests", title: "Data requests & policy", phase: "Phase 3a", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },

  // Marketing site (8 pages - Phase 4)
  { id: "mkt-home", surface: "Marketing", module: "Public", route: "/", title: "Home", phase: "Phase 4", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "mkt-how", surface: "Marketing", module: "Public", route: "/how-it-works", title: "How it works", phase: "Phase 4", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "mkt-pricing", surface: "Marketing", module: "Public", route: "/pricing", title: "Pricing", phase: "Phase 4", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "mkt-demo", surface: "Marketing", module: "Public", route: "/demo", title: "Request a demo", phase: "Phase 4", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "mkt-pilot", surface: "Marketing", module: "Public", route: "/pilot", title: "Pilot signup", phase: "Phase 4", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "mkt-school", surface: "Marketing", module: "Public", route: "/for-my-school", title: "Bring this to my school", phase: "Phase 4", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "mkt-privacy", surface: "Marketing", module: "Legal", route: "/privacy", title: "Privacy policy", phase: "Phase 4", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
  { id: "mkt-terms", surface: "Marketing", module: "Legal", route: "/terms", title: "Terms of service", phase: "Phase 4", built: false, fourStatesDone: false, responsiveChecked: false, accessibilityChecked: false, translationsWired: false },
];
