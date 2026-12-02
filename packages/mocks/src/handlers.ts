import { http, HttpResponse } from "msw";
import type {
  AuthSession,
  PermissionString,
  RoleId,
  SimulatorTriggerAction,
} from "@busride/api-client";
import { ensureMockDb, persistMockDb, resetMockDb } from "./db";
import {
  advanceSimulator,
  getLiveBusPositions,
  resetSimulatorState,
  triggerSimulatorEdgeCase,
} from "./simulator";

function paginateAndFilter<T extends object>(
  items: T[],
  url: URL,
  searchFields: Array<keyof T>,
) {
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const status = url.searchParams.get("status") ?? "";
  const schoolId = url.searchParams.get("schoolId") ?? "";
  const role = url.searchParams.get("role") ?? "";
  const sort = url.searchParams.get("sort") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const pageSize = Math.min(1000, Math.max(1, Number(url.searchParams.get("pageSize") ?? 25)));

  let filtered = items.filter((item) => {
    const rec = item as Record<string, unknown>;
    if (status && rec.status !== status) return false;
    if (schoolId && rec.schoolId !== schoolId) return false;
    if (role && rec.role !== role) return false;
    if (q) {
      const matched = searchFields.some((f) => {
        const val = rec[f as string];
        return typeof val === "string" && val.toLowerCase().includes(q);
      });
      if (!matched) return false;
    }
    return true;
  });

  if (sort) {
    const desc = sort.startsWith("-");
    const key = desc ? sort.slice(1) : sort;
    filtered = [...filtered].sort((a, b) => {
      const av = String((a as Record<string, unknown>)[key] ?? "");
      const bv = String((b as Record<string, unknown>)[key] ?? "");
      return desc ? bv.localeCompare(av) : av.localeCompare(bv);
    });
  }

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const data = filtered.slice(start, start + pageSize);

  return {
    data,
    meta: { page, pageSize, total },
  };
}

function apiError(status: number, code: string, message: string, fields?: Record<string, string>) {
  return HttpResponse.json({ error: { code, message, fields } }, { status });
}

export const handlers = [
  // Auth & Demo Role Switcher
  http.get("*/v1/auth/demo-users", async () => {
    const db = await ensureMockDb();
    return HttpResponse.json({ data: db.users });
  }),

  http.post("*/v1/auth/login", async ({ request }) => {
    const db = await ensureMockDb();
    const body = (await request.json()) as { userId?: string; email?: string };
    const user =
      db.users.find((u) => u.id === body.userId) ??
      db.users.find((u) => u.email === body.email) ??
      db.users[0];

    if (!user) {
      return apiError(404, "USER_NOT_FOUND", "Demo account not found.");
    }

    const roleDef = db.roles.find((r) => r.id === user.role);
    const session: AuthSession = {
      token: `mock-jwt-${user.id}-${Date.now()}`,
      user,
      permissions: roleDef?.permissions ?? [],
      impersonatedBy: null,
    };
    return HttpResponse.json({ data: session });
  }),

  // Roles & Permissions
  http.get("*/v1/roles", async () => {
    const db = await ensureMockDb();
    return HttpResponse.json({ data: db.roles });
  }),

  http.patch("*/v1/roles/:id", async ({ params, request }) => {
    const db = await ensureMockDb();
    const roleId = params.id as RoleId;
    const body = (await request.json()) as { permissions: PermissionString[] };
    const role = db.roles.find((r) => r.id === roleId);
    if (!role) return apiError(404, "ROLE_NOT_FOUND", "Role does not exist.");

    role.permissions = body.permissions;
    db.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      actorId: "usr_super_1",
      actorName: "Kolawole Balogun",
      actorRole: "super_admin",
      action: "role.permissions_updated",
      targetType: "role",
      targetId: roleId,
      ipAddress: "127.0.0.1",
      diffSummary: `Updated ${body.permissions.length} permissions on ${role.name}`,
      createdAt: new Date().toISOString(),
    });
    await persistMockDb();
    return HttpResponse.json({ data: role });
  }),

  // Pricing
  http.get("*/v1/pricing", async () => {
    const db = await ensureMockDb();
    return HttpResponse.json({ data: db.pricing });
  }),

  // Schools
  http.get("*/v1/schools", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.schools, new URL(request.url), ["name", "city", "email"]),
    );
  }),

  // Buses
  http.get("*/v1/buses", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.buses, new URL(request.url), ["label", "plateNumber"]),
    );
  }),

  // Routes
  http.get("*/v1/routes", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.routes, new URL(request.url), ["name", "code"]),
    );
  }),

  // Students (600 rows for virtualized DataGrid testing)
  http.get("*/v1/students", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.students, new URL(request.url), ["fullName", "grade", "pickupCode"]),
    );
  }),

  // Guardians
  http.get("*/v1/guardians", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.guardians, new URL(request.url), ["name", "email", "phone"]),
    );
  }),

  // Trips
  http.get("*/v1/trips/live", async () => {
    await ensureMockDb();
    return HttpResponse.json({ data: getLiveBusPositions() });
  }),

  http.get("*/v1/trips/live/stream", async ({ request }) => {
    await ensureMockDb();
    const encoder = new TextEncoder();
    let timer: ReturnType<typeof setInterval> | null = null;

    const stream = new ReadableStream({
      start(controller) {
        const pushFrame = () => {
          advanceSimulator(true);
          const payload = JSON.stringify({
            buses: getLiveBusPositions(),
            emittedAt: new Date().toISOString(),
          });
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        };

        pushFrame();
        timer = setInterval(pushFrame, 5000);

        request.signal.addEventListener("abort", () => {
          if (timer) clearInterval(timer);
          try {
            controller.close();
          } catch {
            // Stream already closed
          }
        });
      },
      cancel() {
        if (timer) clearInterval(timer);
      },
    });

    return new HttpResponse(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  }),

  http.get("*/v1/trips/:id/stream", async ({ params, request }) => {
    await ensureMockDb();
    const tripId = String(params.id);
    const encoder = new TextEncoder();
    let timer: ReturnType<typeof setInterval> | null = null;

    const stream = new ReadableStream({
      start(controller) {
        const pushFrame = () => {
          advanceSimulator(true);
          const bus = getLiveBusPositions().find((b) => b.tripId === tripId);
          if (bus) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(bus)}\n\n`));
          }
        };

        pushFrame();
        timer = setInterval(pushFrame, 5000);

        request.signal.addEventListener("abort", () => {
          if (timer) clearInterval(timer);
          try {
            controller.close();
          } catch {
            // Stream already closed
          }
        });
      },
      cancel() {
        if (timer) clearInterval(timer);
      },
    });

    return new HttpResponse(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  }),

  http.get("*/v1/trips", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.trips, new URL(request.url), ["routeName", "busLabel", "driverName"]),
    );
  }),

  // Simulator controls
  http.post("*/v1/simulator/trigger", async ({ request }) => {
    await ensureMockDb();
    const body = (await request.json()) as { action: SimulatorTriggerAction; tripId?: string };
    const buses = triggerSimulatorEdgeCase(body.action, body.tripId);
    return HttpResponse.json({ data: { buses } });
  }),

  http.post("*/v1/simulator/reset", async () => {
    await resetMockDb();
    resetSimulatorState();
    return HttpResponse.json({ data: { reset: true } });
  }),

  // Audit logs & PII reveal
  http.get("*/v1/audit-logs", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.auditLogs, new URL(request.url), [
        "actorName",
        "action",
        "targetId",
        "diffSummary",
      ]),
    );
  }),

  http.post("*/v1/audit/reveal", async ({ request }) => {
    const db = await ensureMockDb();
    const body = (await request.json()) as {
      targetType: string;
      targetId: string;
      fieldName: string;
      actorName: string;
      actorRole: RoleId;
    };

    db.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      actorId: "session_actor",
      actorName: body.actorName,
      actorRole: body.actorRole,
      action: "pii.revealed",
      targetType: body.targetType,
      targetId: body.targetId,
      ipAddress: "127.0.0.1",
      diffSummary: `Revealed masked field "${body.fieldName}"`,
      createdAt: new Date().toISOString(),
    });
    await persistMockDb();
    return HttpResponse.json({ data: { logged: true } });
  }),

  // Incidents, Tickets, Invoices, Notifications
  http.get("*/v1/incidents", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.incidents, new URL(request.url), ["title", "type", "severity"]),
    );
  }),

  http.get("*/v1/tickets", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.tickets, new URL(request.url), ["subject", "requesterName", "priority"]),
    );
  }),

  http.get("*/v1/invoices", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.invoices, new URL(request.url), ["invoiceNumber", "schoolName"]),
    );
  }),

  http.get("*/v1/notifications", async ({ request }) => {
    const db = await ensureMockDb();
    return HttpResponse.json(
      paginateAndFilter(db.notifications, new URL(request.url), [
        "recipientMasked",
        "channel",
        "templateKey",
      ]),
    );
  }),
];
