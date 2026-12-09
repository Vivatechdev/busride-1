import type {
  AbsenceRecord,
  Announcement,
  Attendant,
  AuthSession,
  Bus,
  Driver,
  DropoffPassPayload,
  ImportStudentRowInput,
  Incident,
  ParentChildSummary,
  PermissionString,
  PickupPerson,
  PublicTrackingPayload,
  RoleId,
  Route,
  RouteStop,
  SchoolReportsSummary,
  SchoolSettings,
  ShareTrackingLink,
  SimulatorTriggerAction,
  Student,
  StudentDetailResponse,
  TripEvent,
  TripPing,
  TripReplayDetail,
  UserAccount,
} from "@busride/api-client";
import type { MockDatabaseState } from "./fixtures";
import { persistMockDb, resetMockDb } from "./db";
import {
  getLiveBusPositions,
  resetSimulatorState,
  triggerSimulatorEdgeCase,
} from "./simulator";

export interface MockRouteResult {
  status: number;
  body: unknown;
}

export function paginateAndFilter<T extends object>(
  items: T[],
  url: URL,
  searchFields: Array<keyof T>,
) {
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const status = url.searchParams.get("status") ?? "";
  const schoolId = url.searchParams.get("schoolId") ?? "";
  const routeId = url.searchParams.get("routeId") ?? "";
  const role = url.searchParams.get("role") ?? "";
  const date = url.searchParams.get("date") ?? "";
  const sort = url.searchParams.get("sort") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const pageSize = Math.min(1000, Math.max(1, Number(url.searchParams.get("pageSize") ?? 25)));

  let filtered = items.filter((item) => {
    const rec = item as Record<string, unknown>;
    if (status && rec.status !== status && rec.attendanceToday !== status) return false;
    if (schoolId && rec.schoolId !== schoolId) return false;
    if (routeId && rec.routeId !== routeId) return false;
    if (role && rec.role !== role) return false;
    if (date) {
      const stamp = String(rec.startedAt ?? rec.date ?? rec.createdAt ?? "");
      if (!stamp.startsWith(date)) return false;
    }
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
      if (av === bv) return 0;
      return desc ? (bv > av ? 1 : -1) : av > bv ? 1 : -1;
    });
  }

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const data = filtered.slice(start, start + pageSize);

  return { data, meta: { page, pageSize, total } };
}

function err(status: number, code: string, message: string, fields?: Record<string, string>): MockRouteResult {
  return { status, body: { error: { code, message, fields } } };
}

function buildTripReplay(db: MockDatabaseState, tripId: string): TripReplayDetail | null {
  const trip = db.trips.find((t) => t.id === tripId);
  if (!trip) return null;
  const route = db.routes.find((r) => r.id === trip.routeId) ?? null;
  const stops = route?.stops ?? [];
  const startMs = new Date(trip.startedAt).getTime();

  const pings: TripPing[] = [];
  const events: TripEvent[] = [
    {
      id: `evt_${trip.id}_start`,
      tripId: trip.id,
      type: "started",
      label: `${trip.busLabel} departed depot with ${trip.driverName}`,
      occurredAt: new Date(startMs).toISOString(),
    },
  ];

  const count = Math.max(stops.length, 6);
  for (let i = 0; i < count; i++) {
    const stop = stops[i % Math.max(1, stops.length)];
    const nextStop = stops[Math.min(stops.length - 1, (i + 1) % Math.max(1, stops.length))];
    const lat = stop?.lat ?? trip.currentPosition.lat;
    const lng = stop?.lng ?? trip.currentPosition.lng;
    const nextLat = nextStop?.lat ?? lat + 0.002;
    const nextLng = nextStop?.lng ?? lng + 0.002;

    for (let sub = 0; sub < 3; sub++) {
      const frac = sub / 3;
      const tMs = startMs + (i * 3 + sub) * 120_000;
      const speedKmh =
        sub === 0 ? 6 : trip.status === "delayed" ? 18 + (i % 7) : 28 + ((i * 5 + sub) % 18);
      pings.push({
        lat: Number((lat + (nextLat - lat) * frac).toFixed(6)),
        lng: Number((lng + (nextLng - lng) * frac).toFixed(6)),
        heading: Math.round(
          ((Math.atan2(nextLng - lng, nextLat - lat) * 180) / Math.PI + 360) % 360,
        ),
        speedKmh,
        recordedAt: new Date(tMs).toISOString(),
      });
    }

    if (stop) {
      const arrMs = startMs + (i * 3 + 1) * 120_000;
      events.push({
        id: `evt_${trip.id}_stop_${i}`,
        tripId: trip.id,
        type: "stop_arrived",
        label: `Arrived at ${stop.name}`,
        occurredAt: new Date(arrMs).toISOString(),
      });
      events.push({
        id: `evt_${trip.id}_board_${i}`,
        tripId: trip.id,
        type: route?.direction === "afternoon_dropoff" ? "student_dropped" : "student_boarded",
        label:
          route?.direction === "afternoon_dropoff"
            ? `Dropped ${stop.studentCount} students at ${stop.name}`
            : `Boarded ${stop.studentCount} students at ${stop.name}`,
        occurredAt: new Date(arrMs + 35_000).toISOString(),
      });
    }
  }

  if (trip.status === "delayed") {
    events.push({
      id: `evt_${trip.id}_delay`,
      tripId: trip.id,
      type: "delayed",
      label: "Traffic delay (+11 min) flagged automatically",
      occurredAt: new Date(startMs + 900_000).toISOString(),
    });
  }

  events.push({
    id: `evt_${trip.id}_end`,
    tripId: trip.id,
    type: "ended",
    label:
      trip.status === "cancelled"
        ? "Trip cancelled by dispatch"
        : `Trip completed (${trip.boardedCount}/${trip.expectedCount} riders checked)`,
    occurredAt: trip.endedAt ?? new Date(startMs + count * 360_000).toISOString(),
  });

  return { trip, route, pings, events };
}

function buildReportsSummary(db: MockDatabaseState, schoolId: string, range: string): SchoolReportsSummary {
  const schoolStudents = db.students.filter((s) => s.schoolId === schoolId).length;
  const series =
    range === "monthly"
      ? [
          { period: "Week 1", onTimePct: 91, callsAvoided: 142, parentActivationPct: 84 },
          { period: "Week 2", onTimePct: 94, callsAvoided: 168, parentActivationPct: 87 },
          { period: "Week 3", onTimePct: 92, callsAvoided: 159, parentActivationPct: 89 },
          { period: "Week 4", onTimePct: 96, callsAvoided: 184, parentActivationPct: 92 },
        ]
      : [
          { period: "Mon", onTimePct: 93, callsAvoided: 38, parentActivationPct: 90 },
          { period: "Tue", onTimePct: 95, callsAvoided: 41, parentActivationPct: 91 },
          { period: "Wed", onTimePct: 90, callsAvoided: 34, parentActivationPct: 91 },
          { period: "Thu", onTimePct: 96, callsAvoided: 45, parentActivationPct: 92 },
          { period: "Fri", onTimePct: 94, callsAvoided: 42, parentActivationPct: 92 },
        ];

  const avgOnTimePct = Math.round(series.reduce((a, s) => a + s.onTimePct, 0) / series.length);
  const callsAvoidedTotal = series.reduce((a, s) => a + s.callsAvoided, 0);
  const parentActivationPct = series[series.length - 1]?.parentActivationPct ?? 90;

  return {
    kpis: {
      avgOnTimePct,
      callsAvoidedTotal,
      parentActivationPct,
      activeRiders: schoolStudents,
    },
    series,
  };
}

export async function handleMockGet(
  db: MockDatabaseState,
  segments: string[],
  url: URL,
): Promise<MockRouteResult> {
  const routePath = segments.join("/");

  if (routePath === "auth/demo-users") return { status: 200, body: { data: db.users } };
  if (routePath === "roles") return { status: 200, body: { data: db.roles } };
  if (routePath === "pricing") return { status: 200, body: { data: db.pricing } };

  if (routePath === "schools") {
    return { status: 200, body: paginateAndFilter(db.schools, url, ["name", "city", "email"]) };
  }
  if (segments[0] === "schools" && segments[1] && segments[2] === "settings") {
    const settings = db.schoolSettings[segments[1]];
    if (!settings) return err(404, "SCHOOL_NOT_FOUND", "School settings not found.");
    return { status: 200, body: { data: settings } };
  }
  if (segments[0] === "schools" && segments[1] && segments[2] === "reports") {
    const range = url.searchParams.get("range") ?? "weekly";
    return { status: 200, body: { data: buildReportsSummary(db, segments[1], range) } };
  }

  if (routePath === "buses") {
    return { status: 200, body: paginateAndFilter(db.buses, url, ["label", "plateNumber"]) };
  }
  if (routePath === "drivers") {
    return { status: 200, body: paginateAndFilter(db.drivers, url, ["name", "licenseNumber", "phone"]) };
  }
  if (routePath === "attendants") {
    return { status: 200, body: paginateAndFilter(db.attendants, url, ["name", "phone"]) };
  }

  if (routePath === "routes") {
    return { status: 200, body: paginateAndFilter(db.routes, url, ["name", "code"]) };
  }
  if (segments[0] === "routes" && segments[1]) {
    const route = db.routes.find((r) => r.id === segments[1]);
    if (!route) return err(404, "ROUTE_NOT_FOUND", "Route not found.");
    return { status: 200, body: { data: route } };
  }

  if (routePath === "students") {
    return {
      status: 200,
      body: paginateAndFilter(db.students, url, ["fullName", "grade", "pickupCode"]),
    };
  }
  if (segments[0] === "students" && segments[1]) {
    const student = db.students.find((s) => s.id === segments[1]);
    if (!student) return err(404, "STUDENT_NOT_FOUND", "Student not found.");
    const guardians = db.guardians.filter((g) => student.guardianIds.includes(g.id));
    const route = db.routes.find((r) => r.id === student.routeId) ?? null;
    const stop = route?.stops.find((st) => st.id === student.stopId) ?? null;
    const bus = route?.busId ? db.buses.find((b) => b.id === route.busId) ?? null : null;
    const absences = db.absences.filter((a) => a.studentId === student.id);
    const pickupPersons = db.pickupPersons.filter((p) => p.studentId === student.id);
    const payload: StudentDetailResponse = {
      student,
      guardians,
      route,
      stop,
      bus,
      absences,
      pickupPersons,
    };
    return { status: 200, body: { data: payload } };
  }

  if (routePath === "guardians") {
    return { status: 200, body: paginateAndFilter(db.guardians, url, ["name", "email", "phone"]) };
  }

  if (routePath === "trips/live") {
    return { status: 200, body: { data: getLiveBusPositions() } };
  }
  if (segments[0] === "trips" && segments[1] && segments[2] === "replay") {
    const replay = buildTripReplay(db, segments[1]);
    if (!replay) return err(404, "TRIP_NOT_FOUND", "Trip replay not found.");
    return { status: 200, body: { data: replay } };
  }
  if (routePath === "trips") {
    return {
      status: 200,
      body: paginateAndFilter(db.trips, url, ["routeName", "busLabel", "driverName"]),
    };
  }

  if (routePath === "absences") {
    return {
      status: 200,
      body: paginateAndFilter(db.absences, url, ["studentName", "routeName", "reason", "reportedBy"]),
    };
  }
  if (routePath === "incidents") {
    return { status: 200, body: paginateAndFilter(db.incidents, url, ["title", "type", "severity"]) };
  }
  if (routePath === "announcements") {
    return {
      status: 200,
      body: paginateAndFilter(db.announcements, url, ["title", "body", "audienceTarget"]),
    };
  }
  if (routePath === "tickets") {
    return {
      status: 200,
      body: paginateAndFilter(db.tickets, url, ["subject", "requesterName", "priority"]),
    };
  }
  if (routePath === "invoices") {
    return { status: 200, body: paginateAndFilter(db.invoices, url, ["invoiceNumber", "schoolName"]) };
  }
  if (routePath === "users") {
    return { status: 200, body: paginateAndFilter(db.users, url, ["name", "email", "phone"]) };
  }
  if (routePath === "audit-logs") {
    return {
      status: 200,
      body: paginateAndFilter(db.auditLogs, url, ["actorName", "action", "targetId", "diffSummary"]),
    };
  }
  if (routePath === "notifications") {
    return {
      status: 200,
      body: paginateAndFilter(db.notifications, url, ["recipientMasked", "channel", "templateKey"]),
    };
  }

  // Parent PWA endpoints
  if (segments[0] === "track" && segments[1]) {
    const token = segments[1];
    const link = db.shareLinks.find((l) => l.token === token && l.active);
    if (!link) {
      return err(404, "LINK_NOT_FOUND", "Tracking link has expired or been revoked.");
    }
    if (new Date(link.expiresAt).getTime() < Date.now()) {
      return err(410, "LINK_EXPIRED", "Tracking link has expired.");
    }
    const student = db.students.find((s) => s.id === link.studentId) ?? db.students[0]!;
    const school = db.schools.find((s) => s.id === student.schoolId) ?? db.schools[0]!;
    const route = db.routes.find((r) => r.id === student.routeId) ?? null;
    const stop = route?.stops.find((st) => st.id === student.stopId) ?? null;
    const liveBuses = getLiveBusPositions();
    const liveBus =
      liveBuses.find((b) => b.routeId === student.routeId) ??
      liveBuses.find((b) => b.schoolId === student.schoolId) ??
      liveBuses[0] ??
      null;

    const payload: PublicTrackingPayload = {
      token: link.token,
      expiresAt: link.expiresAt,
      child: {
        id: student.id,
        firstName: student.firstName,
        fullName: student.fullName,
        grade: student.grade,
      },
      school: {
        id: school.id,
        name: school.name,
        primaryColor: school.primaryColor,
        logoText: school.logoText,
        phone: school.phone,
      },
      stop,
      liveBus,
    };
    return { status: 200, body: { data: payload } };
  }

  if (routePath === "parent/children") {
    const guardianId = url.searchParams.get("guardianId") ?? "grd_001";
    const guardian = db.guardians.find((g) => g.id === guardianId) ?? db.guardians[0];
    const childIds = new Set(guardian?.studentIds ?? ["stu_001"]);
    const liveBuses = getLiveBusPositions();
    const schoolsById = new Map(db.schools.map((sc) => [sc.id, sc]));
    const routesById = new Map(db.routes.map((r) => [r.id, r]));
    const busesById = new Map(db.buses.map((b) => [b.id, b]));
    const children: ParentChildSummary[] = db.students
      .filter((s) => childIds.has(s.id))
      .map((student) => {
        const school = schoolsById.get(student.schoolId) ?? db.schools[0]!;
        const route = student.routeId ? routesById.get(student.routeId) ?? null : null;
        const stop = route?.stops.find((st) => st.id === student.stopId) ?? null;
        const bus = route?.busId ? busesById.get(route.busId) ?? null : null;
        const activeTrip =
          liveBuses.find((lb) => lb.routeId === student.routeId) ??
          liveBuses.find((lb) => lb.busId === bus?.id) ??
          null;
        return { student, school, route, stop, bus, activeTrip };
      });
    return { status: 200, body: { data: children } };
  }

  if (routePath === "parent/alerts") {
    return { status: 200, body: { data: db.parentAlerts } };
  }

  if (routePath === "parent/preferences") {
    return { status: 200, body: { data: db.parentPrefs } };
  }

  if (segments[0] === "parent" && segments[1] === "pass" && segments[2]) {
    const student = db.students.find((s) => s.id === segments[2]) ?? db.students[0]!;
    const school = db.schools.find((sc) => sc.id === student.schoolId) ?? db.schools[0]!;
    const route = db.routes.find((r) => r.id === student.routeId);
    const stop = route?.stops.find((st) => st.id === student.stopId);
    const override = db.passOverrides[student.id];
    const expiresAt = override?.expiresAt ?? new Date(Date.now() + 15 * 60_000).toISOString();
    const code = override?.code ?? student.pickupCode;
    const payload: DropoffPassPayload = {
      studentId: student.id,
      studentName: student.fullName,
      grade: student.grade,
      schoolName: school.name,
      stopName: stop?.name ?? "Main Stop",
      code,
      qrPayload: `BUSRIDE:PASS:${student.id}:${code}:${expiresAt}`,
      expiresAt,
    };
    return { status: 200, body: { data: payload } };
  }

  if (routePath === "pickup-persons") {
    const studentId = url.searchParams.get("studentId") ?? "";
    const filtered = studentId
      ? db.pickupPersons.filter((p) => p.studentId === studentId)
      : db.pickupPersons;
    return { status: 200, body: { data: filtered } };
  }

  if (routePath === "share-links") {
    return { status: 200, body: { data: db.shareLinks } };
  }

  return err(404, "NOT_FOUND", `Unknown mock endpoint /v1/${routePath}`);
}

export async function handleMockPost(
  db: MockDatabaseState,
  segments: string[],
  rawBody: unknown,
): Promise<MockRouteResult> {
  const routePath = segments.join("/");
  const body = (rawBody ?? {}) as Record<string, unknown>;

  if (routePath === "auth/login") {
    const user =
      db.users.find((u) => u.id === body.userId) ??
      db.users.find((u) => u.email === body.email) ??
      db.users[0];
    if (!user) return err(404, "USER_NOT_FOUND", "Demo account not found.");
    const roleDef = db.roles.find((r) => r.id === user.role);
    const session: AuthSession = {
      token: `mock-jwt-${user.id}-${Date.now()}`,
      user,
      permissions: roleDef?.permissions ?? [],
      impersonatedBy: null,
    };
    return { status: 200, body: { data: session } };
  }

  if (routePath === "audit/reveal") {
    db.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      actorId: "session_actor",
      actorName: String(body.actorName ?? "Staff"),
      actorRole: (body.actorRole as RoleId) ?? "school_owner",
      action: "pii.revealed",
      targetType: String(body.targetType ?? "record"),
      targetId: String(body.targetId ?? ""),
      ipAddress: "127.0.0.1",
      diffSummary: `Revealed masked field "${String(body.fieldName ?? "phone")}"`,
      createdAt: new Date().toISOString(),
    });
    await persistMockDb();
    return { status: 200, body: { data: { logged: true } } };
  }

  if (routePath === "buses") {
    const created: Bus = {
      id: `bus_${Date.now()}`,
      schoolId: String(body.schoolId ?? "sch_lagos_prep"),
      plateNumber: String(body.plateNumber ?? "LSD-999AA"),
      label: String(body.label ?? "New Bus"),
      capacity: Number(body.capacity ?? 24),
      driverId: (body.driverId as string | null) ?? null,
      attendantId: (body.attendantId as string | null) ?? null,
      routeId: (body.routeId as string | null) ?? null,
      status: (body.status as Bus["status"]) ?? "active",
      liveStatus: "on_time",
      lastPingAt: new Date().toISOString(),
    };
    db.buses.unshift(created);
    await persistMockDb();
    return { status: 201, body: { data: created } };
  }

  if (routePath === "drivers") {
    const created: Driver = {
      id: `drv_${Date.now()}`,
      schoolId: String(body.schoolId ?? "sch_lagos_prep"),
      name: String(body.name ?? "New Driver"),
      phone: String(body.phone ?? "+2348030000000"),
      licenseNumber: String(body.licenseNumber ?? "LAG-99001"),
      complianceScore: 95,
      status: (body.status as Driver["status"]) ?? "active",
    };
    db.drivers.unshift(created);
    await persistMockDb();
    return { status: 201, body: { data: created } };
  }

  if (routePath === "attendants") {
    const created: Attendant = {
      id: `att_${Date.now()}`,
      schoolId: String(body.schoolId ?? "sch_lagos_prep"),
      name: String(body.name ?? "New Attendant"),
      phone: String(body.phone ?? "+2348030000000"),
      status: (body.status as Attendant["status"]) ?? "active",
    };
    db.attendants.unshift(created);
    await persistMockDb();
    return { status: 201, body: { data: created } };
  }

  if (routePath === "routes") {
    const routeId = `rte_${Date.now()}`;
    const rawStops = (body.stops as Array<Omit<RouteStop, "id" | "routeId">> | undefined) ?? [];
    const stops: RouteStop[] = rawStops.map((s, idx) => ({
      ...s,
      id: `${routeId}_stp_${idx + 1}`,
      routeId,
      order: idx + 1,
    }));
    const created: Route = {
      id: routeId,
      schoolId: String(body.schoolId ?? "sch_lagos_prep"),
      name: String(body.name ?? "New Route"),
      code: String(body.code ?? `R-${db.routes.length + 1}`),
      direction: (body.direction as Route["direction"]) ?? "morning_pickup",
      busId: (body.busId as string | null) ?? null,
      stops,
      studentCount: stops.reduce((a, s) => a + Number(s.studentCount ?? 0), 0),
      estimatedMinutes: Math.max(20, stops.length * 6),
    };
    db.routes.unshift(created);
    await persistMockDb();
    return { status: 201, body: { data: created } };
  }

  if (routePath === "students") {
    const firstName = String(body.firstName ?? "Student");
    const lastName = String(body.lastName ?? "Rider");
    const created: Student = {
      id: `stu_${Date.now()}`,
      schoolId: String(body.schoolId ?? "sch_lagos_prep"),
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      grade: String(body.grade ?? "Primary 4"),
      routeId: String(body.routeId ?? db.routes[0]?.id ?? "rte_01"),
      stopId: String(body.stopId ?? db.routes[0]?.stops[0]?.id ?? "rte_01_stp_01"),
      guardianIds: [db.guardians[0]?.id ?? "grd_001"],
      pickupCode: String(Math.floor(1000 + Math.random() * 8999)),
      attendanceToday: "pending",
      status: "active",
    };
    db.students.unshift(created);
    await persistMockDb();
    return { status: 201, body: { data: created } };
  }

  if (routePath === "students/import") {
    const schoolId = String(body.schoolId ?? "sch_lagos_prep");
    const rows = (body.rows as ImportStudentRowInput[] | undefined) ?? [];
    const createdStudents: Student[] = rows.map((row, idx) => {
      const stuId = `stu_imp_${Date.now()}_${idx}`;
      const grdId = `grd_imp_${Date.now()}_${idx}`;
      db.guardians.unshift({
        id: grdId,
        schoolId,
        name: row.guardianName,
        phone: row.guardianPhone,
        email: `${row.guardianName.toLowerCase().replace(/\s+/g, ".")}@example.ng`,
        address: "Imported Guardian Address, Lagos",
        verified: true,
        studentIds: [stuId],
      });
      return {
        id: stuId,
        schoolId,
        firstName: row.firstName,
        lastName: row.lastName,
        fullName: `${row.firstName} ${row.lastName}`,
        grade: row.grade,
        routeId: row.routeId,
        stopId: row.stopId,
        guardianIds: [grdId],
        pickupCode: String(1000 + ((Date.now() + idx * 17) % 8999)),
        attendanceToday: "pending",
        status: "active",
      };
    });
    db.students.unshift(...createdStudents);
    await persistMockDb();
    return {
      status: 201,
      body: { data: { importedCount: createdStudents.length, students: createdStudents } },
    };
  }

  if (routePath === "announcements") {
    const created: Announcement = {
      id: `ann_${Date.now()}`,
      schoolId: String(body.schoolId ?? "sch_lagos_prep"),
      title: String(body.title ?? "School Notice"),
      body: String(body.body ?? ""),
      audience: (body.audience as Announcement["audience"]) ?? "all",
      audienceTarget: String(body.audienceTarget ?? "All Guardians"),
      status: (body.status as Announcement["status"]) ?? "sent",
      scheduledAt: String(body.scheduledAt ?? new Date().toISOString()),
      deliveredCount: body.status === "scheduled" ? 0 : 185,
      readCount: body.status === "scheduled" ? 0 : 42,
      createdAt: new Date().toISOString(),
    };
    db.announcements.unshift(created);
    await persistMockDb();
    return { status: 201, body: { data: created } };
  }

  if (routePath === "users") {
    const created: UserAccount = {
      id: `usr_${Date.now()}`,
      name: String(body.name ?? "Invited Staff"),
      email: String(body.email ?? "staff@school.edu.ng"),
      phone: String(body.phone ?? "+2348030000000"),
      role: (body.role as RoleId) ?? "school_viewer",
      surface: "school",
      schoolId: String(body.schoolId ?? "sch_lagos_prep"),
      status: "invited",
      twoFactorEnabled: false,
      lastActiveAt: new Date().toISOString(),
    };
    db.users.push(created);
    await persistMockDb();
    return { status: 201, body: { data: created } };
  }

  if (routePath === "simulator/trigger") {
    const buses = triggerSimulatorEdgeCase(
      body.action as SimulatorTriggerAction,
      body.tripId as string | undefined,
    );
    return { status: 200, body: { data: { buses } } };
  }

  if (routePath === "simulator/reset") {
    await resetMockDb();
    resetSimulatorState();
    return { status: 200, body: { data: { reset: true } } };
  }

  if (routePath === "absences") {
    const studentId = String(body.studentId ?? db.students[0]?.id ?? "stu_001");
    const student = db.students.find((s) => s.id === studentId) ?? db.students[0]!;
    const route = db.routes.find((r) => r.id === student.routeId) ?? db.routes[0]!;
    const dates = Array.isArray(body.dates) && body.dates.length > 0
      ? (body.dates as string[])
      : [String(body.date ?? new Date().toISOString().slice(0, 10))];
    const createdRecords: AbsenceRecord[] = dates.map((d, idx) => ({
      id: `abs_${Date.now()}_${idx}`,
      schoolId: student.schoolId,
      studentId: student.id,
      studentName: student.fullName,
      grade: student.grade,
      routeId: route.id,
      routeName: route.name,
      date: d,
      reason: String(body.reason ?? "Reported by parent"),
      reportedBy: String(body.reportedBy ?? "Tunde Okafor"),
      status: "reported",
    }));
    db.absences.unshift(...createdRecords);
    const today = new Date().toISOString().slice(0, 10);
    if (dates.includes(today)) {
      student.attendanceToday = "absent";
    }
    db.parentAlerts.unshift({
      id: `pal_${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      type: "announcement",
      title: `Absence reported for ${student.firstName}`,
      body: `School transport desk notified for ${dates.join(", ")}.`,
      createdAt: new Date().toISOString(),
      read: false,
    });
    await persistMockDb();
    return { status: 201, body: { data: createdRecords[0] } };
  }

  if (routePath === "pickup-persons") {
    const created: PickupPerson = {
      id: `pkp_${Date.now()}`,
      studentId: String(body.studentId ?? db.students[0]?.id ?? "stu_001"),
      name: String(body.name ?? "Authorised Person"),
      relationship: String(body.relationship ?? "Relative"),
      phone: String(body.phone ?? "+2348030000000"),
      expiresAt: (body.expiresAt as string | null) ?? null,
      active: true,
    };
    db.pickupPersons.unshift(created);
    await persistMockDb();
    return { status: 201, body: { data: created } };
  }

  if (routePath === "share-links") {
    const studentId = String(body.studentId ?? db.students[0]?.id ?? "stu_001");
    const student = db.students.find((s) => s.id === studentId) ?? db.students[0]!;
    const hours = Math.max(1, Number(body.hours ?? 6));
    const token = `trk_${Math.random().toString(36).slice(2, 10)}`;
    const created: ShareTrackingLink = {
      id: `shr_${Date.now()}`,
      token,
      studentId: student.id,
      studentName: student.fullName,
      label: String(body.label ?? "Shared tracking link"),
      expiresAt: new Date(Date.now() + hours * 3600_000).toISOString(),
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.shareLinks.unshift(created);
    await persistMockDb();
    return { status: 201, body: { data: created } };
  }

  if (segments[0] === "parent" && segments[1] === "pass" && segments[2] && segments[3] === "regenerate") {
    const student = db.students.find((s) => s.id === segments[2]) ?? db.students[0]!;
    const school = db.schools.find((sc) => sc.id === student.schoolId) ?? db.schools[0]!;
    const route = db.routes.find((r) => r.id === student.routeId);
    const stop = route?.stops.find((st) => st.id === student.stopId);
    const code = String(Math.floor(1000 + Math.random() * 8999));
    const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
    db.passOverrides[student.id] = { code, expiresAt };
    student.pickupCode = code;
    await persistMockDb();
    const payload: DropoffPassPayload = {
      studentId: student.id,
      studentName: student.fullName,
      grade: student.grade,
      schoolName: school.name,
      stopName: stop?.name ?? "Main Stop",
      code,
      qrPayload: `BUSRIDE:PASS:${student.id}:${code}:${expiresAt}`,
      expiresAt,
    };
    return { status: 200, body: { data: payload } };
  }

  if (routePath === "restore") {
    const resource = String(body.resource ?? "") as
      | "buses"
      | "drivers"
      | "attendants"
      | "routes"
      | "students"
      | "announcements"
      | "pickup-persons"
      | "share-links";
    const item = body.item as Record<string, unknown> | undefined;
    const allowed: Record<string, unknown[]> = {
      buses: db.buses,
      drivers: db.drivers,
      attendants: db.attendants,
      routes: db.routes,
      students: db.students,
      announcements: db.announcements,
      "pickup-persons": db.pickupPersons,
      "share-links": db.shareLinks,
    };
    const collection = allowed[resource];
    if (!collection || !item || typeof item.id !== "string") {
      return err(400, "INVALID_RESTORE", "Invalid resource or snapshot item.");
    }
    const exists = collection.some((row) => (row as { id?: string }).id === item.id);
    if (!exists) {
      collection.unshift(item);
      await persistMockDb();
    }
    return { status: 200, body: { data: item } };
  }

  return err(404, "NOT_FOUND", `Unknown mock POST endpoint /v1/${routePath}`);
}

export async function handleMockPatch(
  db: MockDatabaseState,
  segments: string[],
  rawBody: unknown,
): Promise<MockRouteResult> {
  const body = (rawBody ?? {}) as Record<string, unknown>;

  if (segments[0] === "roles" && segments[1]) {
    const roleId = segments[1] as RoleId;
    const role = db.roles.find((r) => r.id === roleId);
    if (!role) return err(404, "ROLE_NOT_FOUND", "Role does not exist.");
    role.permissions = (body.permissions as PermissionString[]) ?? role.permissions;
    db.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      actorId: "usr_super_1",
      actorName: "Kolawole Balogun",
      actorRole: "super_admin",
      action: "role.permissions_updated",
      targetType: "role",
      targetId: roleId,
      ipAddress: "127.0.0.1",
      diffSummary: `Updated ${role.permissions.length} permissions on ${role.name}`,
      createdAt: new Date().toISOString(),
    });
    await persistMockDb();
    return { status: 200, body: { data: role } };
  }

  if (segments[0] === "buses" && segments[1]) {
    const bus = db.buses.find((b) => b.id === segments[1]);
    if (!bus) return err(404, "BUS_NOT_FOUND", "Bus not found.");
    Object.assign(bus, body);
    await persistMockDb();
    return { status: 200, body: { data: bus } };
  }

  if (segments[0] === "routes" && segments[1]) {
    const route = db.routes.find((r) => r.id === segments[1]);
    if (!route) return err(404, "ROUTE_NOT_FOUND", "Route not found.");
    Object.assign(route, body);
    if (Array.isArray(body.stops)) {
      route.stops = (body.stops as RouteStop[]).map((s, idx) => ({ ...s, order: idx + 1 }));
      route.studentCount = route.stops.reduce((a, s) => a + Number(s.studentCount ?? 0), 0);
    }
    await persistMockDb();
    return { status: 200, body: { data: route } };
  }

  if (segments[0] === "students" && segments[1]) {
    const stu = db.students.find((s) => s.id === segments[1]);
    if (!stu) return err(404, "STUDENT_NOT_FOUND", "Student not found.");
    Object.assign(stu, body);
    stu.fullName = `${stu.firstName} ${stu.lastName}`;
    await persistMockDb();
    return { status: 200, body: { data: stu } };
  }

  if (segments[0] === "absences" && segments[1]) {
    const abs = db.absences.find((a) => a.id === segments[1]);
    if (!abs) return err(404, "ABSENCE_NOT_FOUND", "Absence record not found.");
    Object.assign(abs, body);
    await persistMockDb();
    return { status: 200, body: { data: abs } };
  }

  if (segments[0] === "incidents" && segments[1]) {
    const inc = db.incidents.find((i) => i.id === segments[1]) as Incident | undefined;
    if (!inc) return err(404, "INCIDENT_NOT_FOUND", "Incident not found.");
    Object.assign(inc, body);
    await persistMockDb();
    return { status: 200, body: { data: inc } };
  }

  if (segments[0] === "schools" && segments[1] && segments[2] === "settings") {
    const settings = db.schoolSettings[segments[1]] as SchoolSettings | undefined;
    if (!settings) return err(404, "SCHOOL_NOT_FOUND", "School settings not found.");
    Object.assign(settings, body);
    const school = db.schools.find((s) => s.id === segments[1]);
    if (school) {
      school.name = settings.name;
      school.primaryColor = settings.primaryColor;
      school.logoText = settings.logoText;
    }
    await persistMockDb();
    return { status: 200, body: { data: settings } };
  }

  if (segments[0] === "users" && segments[1]) {
    const user = db.users.find((u) => u.id === segments[1]);
    if (!user) return err(404, "USER_NOT_FOUND", "User not found.");
    Object.assign(user, body);
    await persistMockDb();
    return { status: 200, body: { data: user } };
  }

  if (segments[0] === "parent" && segments[1] === "alerts" && segments[2]) {
    if (segments[2] === "mark-all-read") {
      db.parentAlerts.forEach((a) => {
        a.read = true;
      });
      await persistMockDb();
      return { status: 200, body: { data: db.parentAlerts } };
    }
    const alert = db.parentAlerts.find((a) => a.id === segments[2]);
    if (!alert) return err(404, "ALERT_NOT_FOUND", "Alert not found.");
    alert.read = typeof body.read === "boolean" ? body.read : true;
    await persistMockDb();
    return { status: 200, body: { data: alert } };
  }

  if (segments[0] === "parent" && segments[1] === "preferences") {
    Object.assign(db.parentPrefs, body);
    await persistMockDb();
    return { status: 200, body: { data: db.parentPrefs } };
  }

  return err(404, "NOT_FOUND", "Unknown mock PATCH endpoint.");
}

export async function handleMockDelete(
  db: MockDatabaseState,
  segments: string[],
): Promise<MockRouteResult> {
  const [resource, id] = segments;
  if (!resource || !id) {
    return err(400, "INVALID_DELETE", "Missing resource or record ID.");
  }

  const collections: Record<string, unknown[]> = {
    buses: db.buses,
    drivers: db.drivers,
    attendants: db.attendants,
    routes: db.routes,
    students: db.students,
    announcements: db.announcements,
    "pickup-persons": db.pickupPersons,
    "share-links": db.shareLinks,
  };

  const list = collections[resource];
  if (!list) {
    return err(404, "NOT_FOUND", `Unknown mock DELETE endpoint /v1/${segments.join("/")}`);
  }

  const idx = list.findIndex((item) => (item as { id?: string }).id === id);
  if (idx < 0) {
    return err(404, "RECORD_NOT_FOUND", "Record not found.");
  }

  const [removed] = list.splice(idx, 1);
  await persistMockDb();
  return { status: 200, body: { data: removed } };
}
