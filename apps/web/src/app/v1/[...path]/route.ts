import { NextRequest, NextResponse } from "next/server";
import {
  appEnv,
  type AuthSession,
  type PermissionString,
  type RoleId,
  type SimulatorTriggerAction,
} from "@busride/api-client";
import {
  advanceSimulator,
  getLiveBusPositions,
  getMockDbSync,
  resetMockDb,
  resetSimulatorState,
  triggerSimulatorEdgeCase,
} from "@busride/mocks";

export const dynamic = "force-dynamic";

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

  return { data, meta: { page, pageSize, total } };
}

function mocksDisabledResponse() {
  return NextResponse.json(
    { error: { code: "MOCKS_DISABLED", message: "Server mock fallback is disabled." } },
    { status: 404 },
  );
}

export async function GET(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  if (!appEnv.useMocks) return mocksDisabledResponse();

  const segments = context.params.path ?? [];
  const routePath = segments.join("/");
  const url = new URL(request.url);
  const db = getMockDbSync();

  if (routePath === "auth/demo-users") {
    return NextResponse.json({ data: db.users });
  }
  if (routePath === "roles") {
    return NextResponse.json({ data: db.roles });
  }
  if (routePath === "pricing") {
    return NextResponse.json({ data: db.pricing });
  }
  if (routePath === "schools") {
    return NextResponse.json(paginateAndFilter(db.schools, url, ["name", "city", "email"]));
  }
  if (routePath === "buses") {
    return NextResponse.json(paginateAndFilter(db.buses, url, ["label", "plateNumber"]));
  }
  if (routePath === "routes") {
    return NextResponse.json(paginateAndFilter(db.routes, url, ["name", "code"]));
  }
  if (routePath === "students") {
    return NextResponse.json(
      paginateAndFilter(db.students, url, ["fullName", "grade", "pickupCode"]),
    );
  }
  if (routePath === "guardians") {
    return NextResponse.json(paginateAndFilter(db.guardians, url, ["name", "email", "phone"]));
  }
  if (routePath === "trips") {
    return NextResponse.json(
      paginateAndFilter(db.trips, url, ["routeName", "busLabel", "driverName"]),
    );
  }
  if (routePath === "trips/live") {
    return NextResponse.json({ data: getLiveBusPositions() });
  }
  if (routePath === "trips/live/stream" || (segments[0] === "trips" && segments[2] === "stream")) {
    const singleTripId = segments[0] === "trips" && segments[2] === "stream" ? segments[1] : null;
    const encoder = new TextEncoder();
    let timer: ReturnType<typeof setInterval> | null = null;

    const stream = new ReadableStream({
      start(controller) {
        const pushFrame = () => {
          advanceSimulator(true);
          if (singleTripId) {
            const bus = getLiveBusPositions().find((b) => b.tripId === singleTripId);
            if (bus) controller.enqueue(encoder.encode(`data: ${JSON.stringify(bus)}\n\n`));
          } else {
            const payload = JSON.stringify({
              buses: getLiveBusPositions(),
              emittedAt: new Date().toISOString(),
            });
            controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
          }
        };
        pushFrame();
        timer = setInterval(pushFrame, 5000);
        request.signal.addEventListener("abort", () => {
          if (timer) clearInterval(timer);
          try {
            controller.close();
          } catch {
            // Already closed
          }
        });
      },
      cancel() {
        if (timer) clearInterval(timer);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  }
  if (routePath === "audit-logs") {
    return NextResponse.json(
      paginateAndFilter(db.auditLogs, url, ["actorName", "action", "targetId", "diffSummary"]),
    );
  }
  if (routePath === "incidents") {
    return NextResponse.json(paginateAndFilter(db.incidents, url, ["title", "type", "severity"]));
  }
  if (routePath === "tickets") {
    return NextResponse.json(
      paginateAndFilter(db.tickets, url, ["subject", "requesterName", "priority"]),
    );
  }
  if (routePath === "invoices") {
    return NextResponse.json(paginateAndFilter(db.invoices, url, ["invoiceNumber", "schoolName"]));
  }
  if (routePath === "notifications") {
    return NextResponse.json(
      paginateAndFilter(db.notifications, url, ["recipientMasked", "channel", "templateKey"]),
    );
  }

  return NextResponse.json(
    { error: { code: "NOT_FOUND", message: `Unknown mock endpoint /v1/${routePath}` } },
    { status: 404 },
  );
}

export async function POST(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  if (!appEnv.useMocks) return mocksDisabledResponse();

  const routePath = (context.params.path ?? []).join("/");
  const db = getMockDbSync();

  if (routePath === "auth/login") {
    const body = (await request.json()) as { userId?: string; email?: string };
    const user =
      db.users.find((u) => u.id === body.userId) ??
      db.users.find((u) => u.email === body.email) ??
      db.users[0];
    if (!user) {
      return NextResponse.json(
        { error: { code: "USER_NOT_FOUND", message: "Account not found." } },
        { status: 404 },
      );
    }
    const roleDef = db.roles.find((r) => r.id === user.role);
    const session: AuthSession = {
      token: `mock-jwt-${user.id}-${Date.now()}`,
      user,
      permissions: roleDef?.permissions ?? [],
      impersonatedBy: null,
    };
    return NextResponse.json({ data: session });
  }

  if (routePath === "audit/reveal") {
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
    return NextResponse.json({ data: { logged: true } });
  }

  if (routePath === "simulator/trigger") {
    const body = (await request.json()) as { action: SimulatorTriggerAction; tripId?: string };
    const buses = triggerSimulatorEdgeCase(body.action, body.tripId);
    return NextResponse.json({ data: { buses } });
  }

  if (routePath === "simulator/reset") {
    await resetMockDb();
    resetSimulatorState();
    return NextResponse.json({ data: { reset: true } });
  }

  return NextResponse.json(
    { error: { code: "NOT_FOUND", message: `Unknown mock endpoint /v1/${routePath}` } },
    { status: 404 },
  );
}

export async function PATCH(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  if (!appEnv.useMocks) return mocksDisabledResponse();

  const segments = context.params.path ?? [];
  const db = getMockDbSync();

  if (segments[0] === "roles" && segments[1]) {
    const roleId = segments[1] as RoleId;
    const body = (await request.json()) as { permissions: PermissionString[] };
    const role = db.roles.find((r) => r.id === roleId);
    if (!role) {
      return NextResponse.json(
        { error: { code: "ROLE_NOT_FOUND", message: "Role not found." } },
        { status: 404 },
      );
    }
    role.permissions = body.permissions;
    return NextResponse.json({ data: role });
  }

  return NextResponse.json(
    { error: { code: "NOT_FOUND", message: "Unknown mock PATCH endpoint" } },
    { status: 404 },
  );
}
