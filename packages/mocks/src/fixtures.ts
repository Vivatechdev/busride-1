import { faker } from "@faker-js/faker";
import type {
  AbsenceRecord,
  Announcement,
  Attendant,
  AuditLogEntry,
  Bus,
  Driver,
  Guardian,
  Incident,
  Invoice,
  InvoiceStatus,
  NotificationLog,
  ParentAlertItem,
  ParentNotificationPrefs,
  PickupPerson,
  PricingConfig,
  RoleDefinition,
  RoleId,
  Route,
  RouteStop,
  School,
  SchoolSettings,
  ShareTrackingLink,
  Student,
  Ticket,
  Trip,
  UserAccount,
} from "@busride/api-client";
import pricingData from "./data/pricing.mock.json";
import permissionsData from "./data/permissions.mock.json";

export interface MockDatabaseState {
  schools: School[];
  buses: Bus[];
  drivers: Driver[];
  attendants: Attendant[];
  routes: Route[];
  students: Student[];
  guardians: Guardian[];
  trips: Trip[];
  incidents: Incident[];
  tickets: Ticket[];
  invoices: Invoice[];
  auditLogs: AuditLogEntry[];
  notifications: NotificationLog[];
  announcements: Announcement[];
  absences: AbsenceRecord[];
  pickupPersons: PickupPerson[];
  shareLinks: ShareTrackingLink[];
  parentAlerts: ParentAlertItem[];
  parentPrefs: ParentNotificationPrefs;
  passOverrides: Record<string, { code: string; expiresAt: string }>;
  schoolSettings: Record<string, SchoolSettings>;
  roles: RoleDefinition[];
  users: UserAccount[];
  pricing: PricingConfig;
}

const SCHOOL_SEEDS: Array<
  Pick<
    School,
    "id" | "name" | "slug" | "city" | "status" | "planId" | "primaryColor" | "logoText" | "lat" | "lng"
  >
> = [
  {
    id: "sch_lagos_prep",
    name: "Lekki Heights Preparatory",
    slug: "lekki-heights",
    city: "Lagos",
    status: "active",
    planId: "enterprise",
    primaryColor: "#F97316",
    logoText: "LH",
    lat: 6.4474,
    lng: 3.4723,
  },
  {
    id: "sch_ikeja_grammar",
    name: "Ikeja Crescent Academy",
    slug: "ikeja-crescent",
    city: "Lagos",
    status: "active",
    planId: "growth",
    primaryColor: "#EA580C",
    logoText: "IC",
    lat: 6.6018,
    lng: 3.3515,
  },
  {
    id: "sch_abuja_oak",
    name: "Maitama Oak International",
    slug: "maitama-oak",
    city: "Abuja",
    status: "active",
    planId: "growth",
    primaryColor: "#0284C7",
    logoText: "MO",
    lat: 9.082,
    lng: 7.4951,
  },
  {
    id: "sch_vi_star",
    name: "Victoria Island Star School",
    slug: "vi-star",
    city: "Lagos",
    status: "trial",
    planId: "starter",
    primaryColor: "#16A34A",
    logoText: "VS",
    lat: 6.4281,
    lng: 3.4219,
  },
  {
    id: "sch_surulere_bridge",
    name: "Surulere Bridge College",
    slug: "surulere-bridge",
    city: "Lagos",
    status: "suspended",
    planId: "starter",
    primaryColor: "#9333EA",
    logoText: "SB",
    lat: 6.5015,
    lng: 3.358,
  },
];

const NIGERIAN_FIRST_NAMES = [
  "Chinedu",
  "Amina",
  "Tunde",
  "Zainab",
  "Kelechi",
  "Ifeoma",
  "Sadiq",
  "Boluwatife",
  "Ngozi",
  "Yusuf",
  "Damilola",
  "Chisom",
  "Ibrahim",
  "Temiloluwa",
  "Obinna",
  "Fatima",
  "Adeola",
  "Emeka",
  "Hauwa",
  "Segun",
];

const NIGERIAN_LAST_NAMES = [
  "Okafor",
  "Adebayo",
  "Bello",
  "Nwosu",
  "Ogunleye",
  "Danladi",
  "Eze",
  "Balogun",
  "Abubakar",
  "Okonkwo",
  "Akinyemi",
  "Garba",
  "Uche",
  "Fashola",
  "Suleiman",
  "Olatunji",
];

const AREA_CORRIDORS = [
  "Admiralty Way",
  "Chevron Drive",
  "Ikoyi Link",
  "Allen Avenue",
  "Opebi Road",
  "Alausa Secretariat",
  "Bourdillon Road",
  "Wuse II Crescent",
  "Garki Loop",
  "Asokoro Ridge",
  "Adeola Odeku",
  "Bode Thomas",
  "Isaac John",
  "Ajah Express",
  "Victoria Crest",
  "Gbagada Phase II",
  "Magodo Brooks",
  "Ahmadu Bello Way",
];

function pick<T>(arr: readonly T[], index: number): T {
  return arr[index % arr.length] as T;
}

function ngPhone(index: number): string {
  const prefixes = ["0803", "0805", "0809", "0813", "0816", "0903", "0909"];
  const prefix = pick(prefixes, index);
  const tail = String(1000000 + ((index * 7919) % 8999999)).slice(0, 7);
  return `+234${prefix.slice(1)}${tail}`;
}

export function createSeededDatabase(): MockDatabaseState {
  faker.seed(20261130);
  const now = Date.now();

  // 1. Schools (5)
  const schools: School[] = SCHOOL_SEEDS.map((seed, idx) => ({
    ...seed,
    address: `${14 + idx * 7} ${pick(AREA_CORRIDORS, idx * 3)}, ${seed.city}`,
    phone: ngPhone(idx + 1),
    email: `transport@${seed.slug}.edu.ng`,
    busCount: idx === 0 ? 8 : idx === 1 ? 6 : idx === 2 ? 5 : idx === 3 ? 3 : 2,
    studentCount: idx === 0 ? 200 : idx === 1 ? 150 : idx === 2 ? 125 : idx === 3 ? 75 : 50,
    createdAt: new Date(now - (180 - idx * 25) * 86400_000).toISOString(),
  }));

  // 2. Drivers (24) and Attendants (12)
  const drivers: Driver[] = Array.from({ length: 24 }, (_, idx) => {
    const school = pick(schools, idx % 5);
    const name = `${pick(NIGERIAN_FIRST_NAMES, idx)} ${pick(NIGERIAN_LAST_NAMES, idx + 3)}`;
    return {
      id: `drv_${String(idx + 1).padStart(2, "0")}`,
      schoolId: school.id,
      name,
      phone: ngPhone(100 + idx),
      licenseNumber: `LAG-${24000 + idx * 17}`,
      complianceScore: 86 + (idx % 14),
      status: idx === 23 ? "off_duty" : "active",
    };
  });

  const attendants: Attendant[] = Array.from({ length: 12 }, (_, idx) => {
    const school = pick(schools, idx);
    const name = `${pick(NIGERIAN_FIRST_NAMES, idx + 7)} ${pick(NIGERIAN_LAST_NAMES, idx + 5)}`;
    return {
      id: `att_${String(idx + 1).padStart(2, "0")}`,
      schoolId: school.id,
      name,
      phone: ngPhone(200 + idx),
      status: idx === 11 ? "off_duty" : "active",
    };
  });

  // 3. Routes (18 routes, 6–12 stops each)
  const routes: Route[] = Array.from({ length: 18 }, (_, rIdx) => {
    const school = pick(schools, rIdx % 4);
    const stopCount = 6 + (rIdx % 7); // 6 to 12 stops
    const angle = (rIdx * 37 * Math.PI) / 180;
    const corridor = pick(AREA_CORRIDORS, rIdx);
    const routeId = `rte_${String(rIdx + 1).padStart(2, "0")}`;

    const stops: RouteStop[] = Array.from({ length: stopCount }, (__, sIdx) => {
      const progress = (sIdx + 1) / (stopCount + 1);
      const latOffset = Math.sin(angle) * 0.045 * progress + Math.cos(sIdx * 0.8) * 0.004;
      const lngOffset = Math.cos(angle) * 0.045 * progress + Math.sin(sIdx * 0.8) * 0.004;
      const hour = rIdx % 2 === 0 ? 6 : 14;
      const min = 30 + sIdx * 5;
      const hh = String(hour + Math.floor(min / 60)).padStart(2, "0");
      const mm = String(min % 60).padStart(2, "0");

      return {
        id: `${routeId}_stp_${String(sIdx + 1).padStart(2, "0")}`,
        routeId,
        name: sIdx === stopCount - 1 ? `${school.name} Gate` : `${corridor} Stop ${sIdx + 1}`,
        order: sIdx + 1,
        lat: Number((school.lat + latOffset).toFixed(6)),
        lng: Number((school.lng + lngOffset).toFixed(6)),
        scheduledTime: `${hh}:${mm}`,
        studentCount: 3 + ((rIdx + sIdx) % 5),
      };
    });

    return {
      id: routeId,
      schoolId: school.id,
      name: `${corridor} ${rIdx % 2 === 0 ? "Morning" : "Afternoon"} Express`,
      code: `R-${String(rIdx + 1).padStart(2, "0")}`,
      direction: rIdx % 2 === 0 ? "morning_pickup" : "afternoon_dropoff",
      busId: `bus_${String(rIdx + 1).padStart(2, "0")}`,
      stops,
      studentCount: stops.reduce((acc, s) => acc + s.studentCount, 0),
      estimatedMinutes: stopCount * 5 + 10,
    };
  });

  // 4. Buses (24)
  const buses: Bus[] = Array.from({ length: 24 }, (_, bIdx) => {
    const route = routes[bIdx % routes.length] as Route;
    const driver = drivers[bIdx] as Driver;
    const attendant = attendants[bIdx % attendants.length] as Attendant;
    const school = schools.find((s) => s.id === route.schoolId) ?? schools[0]!;
    return {
      id: `bus_${String(bIdx + 1).padStart(2, "0")}`,
      schoolId: school.id,
      plateNumber: `${school.city === "Abuja" ? "ABJ" : "LSD"}-${310 + bIdx}KJA`,
      label: `Bus ${String(bIdx + 1).padStart(2, "0")}`,
      capacity: bIdx % 3 === 0 ? 32 : 24,
      driverId: driver.id,
      attendantId: bIdx < 18 ? attendant.id : null,
      routeId: bIdx < 18 ? route.id : null,
      status: bIdx === 22 ? "maintenance" : bIdx === 23 ? "inactive" : "active",
      liveStatus: bIdx < 8 ? (bIdx === 2 ? "delayed" : "on_time") : "completed",
      lastPingAt: new Date(now - (bIdx < 8 ? 5000 : 3600_000)).toISOString(),
    };
  });

  // 5. Guardians (800) and Students (600)
  // Realistic relationships: some guardians have 2+ children, some students have 2 guardians
  const guardians: Guardian[] = Array.from({ length: 800 }, (_, gIdx) => {
    const school = pick(schools, gIdx % 5);
    const first = pick(NIGERIAN_FIRST_NAMES, gIdx + 2);
    const last = pick(NIGERIAN_LAST_NAMES, gIdx);
    const name = `${first} ${last}`;
    return {
      id: `grd_${String(gIdx + 1).padStart(3, "0")}`,
      schoolId: school.id,
      name,
      phone: ngPhone(1000 + gIdx),
      email: `${first.toLowerCase()}.${last.toLowerCase()}${gIdx + 1}@example.ng`,
      address: `${10 + (gIdx % 80)} ${pick(AREA_CORRIDORS, gIdx)}, ${school.city}`,
      verified: gIdx % 9 !== 0,
      studentIds: [],
    };
  });

  const grades = ["Nursery 2", "Primary 1", "Primary 3", "Primary 5", "JSS 1", "JSS 3", "SS 1", "SS 2"];
  const attendanceStates = ["boarded", "dropped", "pending", "absent"] as const;

  const students: Student[] = Array.from({ length: 600 }, (_, sIdx) => {
    const route = routes[sIdx % routes.length] as Route;
    const stop = route.stops[sIdx % route.stops.length] as RouteStop;
    const primaryGuardian = guardians[sIdx % 520]!; // Allows multiple children on first 520 guardians
    const secondaryGuardian = sIdx % 3 === 0 ? guardians[520 + (sIdx % 280)]! : null;

    // Ensure demo guardian grd_001 has a 2nd active-route sibling on Lekki Heights (stu_005 on rte_05)
    if (sIdx === 4 && !guardians[0]!.studentIds.includes("stu_005")) {
      // Linked below
    }

    const firstName = pick(NIGERIAN_FIRST_NAMES, sIdx + 4);
    const lastName = primaryGuardian.name.split(" ")[1] ?? pick(NIGERIAN_LAST_NAMES, sIdx);
    const studentId = `stu_${String(sIdx + 1).padStart(3, "0")}`;

    const guardianIds = [primaryGuardian.id];
    primaryGuardian.studentIds.push(studentId);
    if (secondaryGuardian) {
      guardianIds.push(secondaryGuardian.id);
      secondaryGuardian.studentIds.push(studentId);
    }
    if (studentId === "stu_005" && !guardianIds.includes(guardians[0]!.id)) {
      guardianIds.push(guardians[0]!.id);
      guardians[0]!.studentIds.push(studentId);
    }

    return {
      id: studentId,
      schoolId: route.schoolId,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      grade: pick(grades, sIdx),
      routeId: route.id,
      stopId: stop.id,
      guardianIds,
      pickupCode: String(1000 + ((sIdx * 37) % 8999)),
      attendanceToday: pick(attendanceStates, sIdx),
      status: sIdx % 40 === 0 ? "inactive" : "active",
    };
  });

  // 6. Trips (90 days of generated history + 8 active live trips)
  const trips: Trip[] = [];
  for (let day = 0; day < 90; day++) {
    const tripsPerDay = day === 0 ? 8 : 6;
    for (let t = 0; t < tripsPerDay; t++) {
      const bus = buses[t]!;
      const route = routes.find((r) => r.id === bus.routeId) ?? routes[t]!;
      const driver = drivers.find((d) => d.id === bus.driverId) ?? drivers[t]!;
      const stop = route.stops[0]!;
      const isLiveToday = day === 0;
      const startMs = now - day * 86400_000 - (isLiveToday ? 18 * 60_000 : 12 * 3600_000);
      const historicalStatuses = ["completed", "completed", "completed", "delayed", "cancelled"] as const;
      const status = isLiveToday ? (t === 2 ? "delayed" : "on_time") : pick(historicalStatuses, day + t);

      trips.push({
        id: `trp_${String(day).padStart(2, "0")}_${String(t + 1).padStart(2, "0")}`,
        schoolId: bus.schoolId,
        routeId: route.id,
        routeName: route.name,
        busId: bus.id,
        busLabel: bus.label,
        driverId: driver.id,
        driverName: driver.name,
        status,
        startedAt: new Date(startMs).toISOString(),
        endedAt: isLiveToday || status === "cancelled" ? null : new Date(startMs + 42 * 60_000).toISOString(),
        etaMinutes: isLiveToday ? 4 + (t % 9) : 0,
        nextStopName: route.stops[Math.min(2, route.stops.length - 1)]?.name ?? stop.name,
        boardedCount: 12 + (t % 10),
        expectedCount: 22,
        lastPingAt: new Date(isLiveToday ? now - 4000 : startMs + 40 * 60_000).toISOString(),
        currentPosition: {
          lat: stop.lat,
          lng: stop.lng,
          heading: (t * 45) % 360,
          speedKmh: isLiveToday ? 28 + (t % 15) : 0,
          recordedAt: new Date(isLiveToday ? now - 4000 : startMs + 40 * 60_000).toISOString(),
        },
      });
    }
  }

  // 7. Incidents (30)
  const incidentTypes = ["delay", "silent_bus", "mechanical", "sos", "behavior"] as const;
  const incidents: Incident[] = Array.from({ length: 30 }, (_, idx) => {
    const school = pick(schools, idx);
    const type = idx === 0 ? "sos" : pick(incidentTypes, idx);
    const severity = type === "sos" ? "critical" : idx % 3 === 0 ? "high" : "medium";
    return {
      id: `inc_${String(idx + 1).padStart(2, "0")}`,
      schoolId: school.id,
      tripId: trips[idx % 20]?.id ?? null,
      busId: buses[idx % 24]?.id ?? null,
      type,
      severity,
      status: idx < 6 ? "open" : idx < 15 ? "acknowledged" : "resolved",
      title:
        type === "sos"
          ? "Driver triggered SOS alert near Lekki Toll"
          : type === "silent_bus"
            ? "Bus GPS silent for more than 4 minutes"
            : type === "delay"
              ? "Traffic congestion causing 12 min delay"
              : "Minor fleet incident logged",
      description: `Automated or driver-reported ${type} record for ${school.name}.`,
      assigneeName: idx % 2 === 0 ? "Tunde Adeyemi" : "Amina Yusuf",
      createdAt: new Date(now - idx * 3600_000 * 4).toISOString(),
    };
  });

  // 8. Support Tickets (40)
  const tickets: Ticket[] = Array.from({ length: 40 }, (_, idx) => {
    const school = pick(schools, idx);
    return {
      id: `tkt_${String(idx + 1).padStart(3, "0")}`,
      schoolId: school.id,
      subject:
        idx % 3 === 0
          ? "Need CSV import template help for new term"
          : idx % 3 === 1
            ? "Parent phone number update verification"
            : "Adjust geofence alert radius for main gate",
      requesterName: `${pick(NIGERIAN_FIRST_NAMES, idx)} ${pick(NIGERIAN_LAST_NAMES, idx + 1)}`,
      priority: idx < 4 ? "urgent" : idx < 12 ? "high" : "normal",
      status: idx < 10 ? "open" : idx < 22 ? "pending" : "resolved",
      createdAt: new Date(now - idx * 7200_000).toISOString(),
      updatedAt: new Date(now - idx * 3600_000).toISOString(),
    };
  });

  // 9. Invoices (60)
  const invoiceStatuses: InvoiceStatus[] = ["paid", "paid", "pending", "overdue", "refunded"];
  const invoices: Invoice[] = Array.from({ length: 60 }, (_, idx) => {
    const school = pick(schools, idx);
    const status = pick(invoiceStatuses, idx);
    const planPrice = school.planId === "enterprise" ? 6000 : school.planId === "growth" ? 8000 : 10000;
    const createdMs = now - idx * 86400_000 * 5;
    return {
      id: `inv_${String(idx + 1).padStart(3, "0")}`,
      schoolId: school.id,
      schoolName: school.name,
      invoiceNumber: `BR-${2026}-${String(1001 + idx)}`,
      planId: school.planId,
      amountNgn: planPrice * school.busCount * 3, // termly sample invoice
      status,
      dueAt: new Date(createdMs + 14 * 86400_000).toISOString(),
      paidAt: status === "paid" ? new Date(createdMs + 3 * 86400_000).toISOString() : null,
    };
  });

  // 10. Staff + Demo Accounts (8 platform staff + school + guardian demo users)
  const users: UserAccount[] = [
    {
      id: "usr_super_1",
      name: "Kolawole Balogun",
      email: "kola@busride.ng",
      phone: ngPhone(900),
      role: "super_admin",
      surface: "platform",
      schoolId: null,
      status: "active",
      twoFactorEnabled: true,
      lastActiveAt: new Date(now - 120_000).toISOString(),
    },
    {
      id: "usr_super_2",
      name: "Ngozi Eze",
      email: "ngozi@busride.ng",
      phone: ngPhone(901),
      role: "super_admin",
      surface: "platform",
      schoolId: null,
      status: "active",
      twoFactorEnabled: true,
      lastActiveAt: new Date(now - 900_000).toISOString(),
    },
    {
      id: "usr_ops_1",
      name: "Sadiq Abubakar",
      email: "sadiq.ops@busride.ng",
      phone: ngPhone(902),
      role: "ops_admin",
      surface: "platform",
      schoolId: null,
      status: "active",
      twoFactorEnabled: true,
      lastActiveAt: new Date(now - 300_000).toISOString(),
    },
    {
      id: "usr_ops_2",
      name: "Damilola Ogunleye",
      email: "dami.ops@busride.ng",
      phone: ngPhone(903),
      role: "ops_admin",
      surface: "platform",
      schoolId: null,
      status: "active",
      twoFactorEnabled: true,
      lastActiveAt: new Date(now - 1800_000).toISOString(),
    },
    {
      id: "usr_support_1",
      name: "Ifeoma Nwosu",
      email: "ifeoma.support@busride.ng",
      phone: ngPhone(904),
      role: "support_agent",
      surface: "platform",
      schoolId: null,
      status: "active",
      twoFactorEnabled: true,
      lastActiveAt: new Date(now - 420_000).toISOString(),
    },
    {
      id: "usr_support_2",
      name: "Yusuf Garba",
      email: "yusuf.support@busride.ng",
      phone: ngPhone(905),
      role: "support_agent",
      surface: "platform",
      schoolId: null,
      status: "active",
      twoFactorEnabled: false,
      lastActiveAt: new Date(now - 3600_000).toISOString(),
    },
    {
      id: "usr_finance_1",
      name: "Adeola Fashola",
      email: "adeola.finance@busride.ng",
      phone: ngPhone(906),
      role: "finance_admin",
      surface: "platform",
      schoolId: null,
      status: "active",
      twoFactorEnabled: true,
      lastActiveAt: new Date(now - 600_000).toISOString(),
    },
    {
      id: "usr_content_1",
      name: "Chisom Uche",
      email: "chisom.cms@busride.ng",
      phone: ngPhone(907),
      role: "content_editor",
      surface: "platform",
      schoolId: null,
      status: "active",
      twoFactorEnabled: true,
      lastActiveAt: new Date(now - 2400_000).toISOString(),
    },
    {
      id: "usr_school_owner",
      name: "Dr. Folake Akinyemi",
      email: "owner@lekki-heights.edu.ng",
      phone: ngPhone(910),
      role: "school_owner",
      surface: "school",
      schoolId: "sch_lagos_prep",
      status: "active",
      twoFactorEnabled: true,
      lastActiveAt: new Date(now - 180_000).toISOString(),
    },
    {
      id: "usr_transport_head",
      name: "Obinna Okafor",
      email: "transport@lekki-heights.edu.ng",
      phone: ngPhone(911),
      role: "transport_head",
      surface: "school",
      schoolId: "sch_lagos_prep",
      status: "active",
      twoFactorEnabled: false,
      lastActiveAt: new Date(now - 240_000).toISOString(),
    },
    {
      id: "usr_school_viewer",
      name: "Hauwa Suleiman",
      email: "viewer@lekki-heights.edu.ng",
      phone: ngPhone(912),
      role: "school_viewer",
      surface: "school",
      schoolId: "sch_lagos_prep",
      status: "active",
      twoFactorEnabled: false,
      lastActiveAt: new Date(now - 480_000).toISOString(),
    },
    {
      id: "usr_guardian_1",
      name: guardians[0]!.name,
      email: guardians[0]!.email,
      phone: guardians[0]!.phone,
      role: "guardian",
      surface: "parent",
      schoolId: guardians[0]!.schoolId,
      status: "active",
      twoFactorEnabled: false,
      lastActiveAt: new Date(now - 60_000).toISOString(),
      linkedStudentIds: guardians[0]!.studentIds,
    },
  ];

  // 11. Audit Logs (200)
  const auditActions = [
    "school.updated",
    "route.reordered",
    "student.imported",
    "pii.revealed",
    "invoice.refunded",
    "role.permissions_updated",
    "trip.force_ended",
    "support.impersonation_started",
  ];
  const auditLogs: AuditLogEntry[] = Array.from({ length: 200 }, (_, idx) => {
    const actor = users[idx % 10]!;
    return {
      id: `aud_${String(idx + 1).padStart(3, "0")}`,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: pick(auditActions, idx),
      targetType: idx % 2 === 0 ? "school" : "student",
      targetId: idx % 2 === 0 ? pick(schools, idx).id : pick(students, idx).id,
      reason: idx % 4 === 0 ? "Verified parent request via support desk" : undefined,
      ipAddress: `102.89.${10 + (idx % 40)}.${20 + (idx % 200)}`,
      diffSummary: "Updated field status -> active",
      createdAt: new Date(now - idx * 1800_000).toISOString(),
    };
  });

  // 12. Notifications (320 across push, whatsapp, sms including failures)
  const channels = ["push", "whatsapp", "sms"] as const;
  const notifStatuses = ["delivered", "delivered", "delivered", "failed", "queued"] as const;
  const notifications: NotificationLog[] = Array.from({ length: 320 }, (_, idx) => {
    const status = pick(notifStatuses, idx);
    const channel = pick(channels, idx);
    return {
      id: `ntf_${String(idx + 1).padStart(3, "0")}`,
      schoolId: pick(schools, idx).id,
      recipientMasked: `+23480****${String(1000 + (idx % 8999))}`,
      channel,
      templateKey: idx % 2 === 0 ? "bus_approaching_stop" : "student_boarded",
      status,
      failureReason: status === "failed" ? "Carrier DND filter rejected SMS" : undefined,
      sentAt: new Date(now - idx * 600_000).toISOString(),
    };
  });

  const roles: RoleDefinition[] = permissionsData.roles.map((r) => ({
    ...r,
    id: r.id as RoleId,
    surface: r.surface as RoleDefinition["surface"],
    permissions: r.permissions as RoleDefinition["permissions"],
  }));

  // 13. Announcements
  const announcements: Announcement[] = [
    {
      id: "ann_01",
      schoolId: "sch_lagos_prep",
      title: "Mid-term resumption morning pickup times",
      body: "All Lekki & Chevron express buses resume 06:30 AM prompt departures on Monday. Please have riders at stops 5 minutes early.",
      audience: "all",
      audienceTarget: "All Guardians",
      status: "sent",
      scheduledAt: new Date(now - 86400_000 * 2).toISOString(),
      deliveredCount: 194,
      readCount: 172,
      createdAt: new Date(now - 86400_000 * 2).toISOString(),
    },
    {
      id: "ann_02",
      schoolId: "sch_lagos_prep",
      title: "Admiralty Way detour update",
      body: "Due to road resurfacing near Admiralty Roundabout, Stop 3 pickup moves 80m east by the plaza gate.",
      audience: "route",
      audienceTarget: routes[0]?.name ?? "Admiralty Way Morning Express",
      status: "sent",
      scheduledAt: new Date(now - 3600_000 * 14).toISOString(),
      deliveredCount: 48,
      readCount: 41,
      createdAt: new Date(now - 3600_000 * 14).toISOString(),
    },
    {
      id: "ann_03",
      schoolId: "sch_lagos_prep",
      title: "End-of-term excursion bus schedule",
      body: "Primary 5 excursion buses depart school gate at 08:30 AM with afternoon return at 02:45 PM.",
      audience: "grade",
      audienceTarget: "Primary 5",
      status: "scheduled",
      scheduledAt: new Date(now + 86400_000 * 3).toISOString(),
      deliveredCount: 0,
      readCount: 0,
      createdAt: new Date(now - 3600_000 * 3).toISOString(),
    },
  ];

  // 14. Parent-reported absences
  const todayDate = new Date(now).toISOString().slice(0, 10);
  const absences: AbsenceRecord[] = students.slice(0, 18).map((stu, idx) => {
    const r = routes.find((rt) => rt.id === stu.routeId) ?? routes[0]!;
    const g = guardians.find((gd) => stu.guardianIds.includes(gd.id)) ?? guardians[0]!;
    return {
      id: `abs_${String(idx + 1).padStart(2, "0")}`,
      schoolId: stu.schoolId,
      studentId: stu.id,
      studentName: stu.fullName,
      grade: stu.grade,
      routeId: r.id,
      routeName: r.name,
      date: todayDate,
      reason:
        idx % 3 === 0
          ? "Family travel"
          : idx % 3 === 1
            ? "Morning clinic appointment"
            : "Parent dropping off directly",
      reportedBy: g.name,
      status: idx < 8 ? "reported" : "acknowledged",
    };
  });

  // 15. Authorised pickup persons
  const pickupPersons: PickupPerson[] = students.slice(0, 60).map((stu, idx) => ({
    id: `pkp_${String(idx + 1).padStart(3, "0")}`,
    studentId: stu.id,
    name: `${pick(NIGERIAN_FIRST_NAMES, idx + 9)} ${stu.lastName}`,
    relationship: idx % 3 === 0 ? "Aunt" : idx % 3 === 1 ? "Family Driver" : "Grandparent",
    phone: ngPhone(3000 + idx),
    expiresAt: idx % 4 === 0 ? new Date(now + 86400_000 * 7).toISOString() : null,
    active: true,
  }));

  // 16. School settings
  const schoolSettings: Record<string, SchoolSettings> = {};
  for (const s of schools) {
    schoolSettings[s.id] = {
      schoolId: s.id,
      name: s.name,
      city: s.city,
      address: s.address,
      phone: s.phone,
      email: s.email,
      primaryColor: s.primaryColor,
      logoText: s.logoText,
      delayThresholdMinutes: 10,
      geofenceRadiusMeters: 150,
      defaultLanguage: "en",
    };
  }

  // 17. Parent share links, alerts feed, preferences & pass overrides
  const demoChild1 = students[0]!;
  const demoChild2 = students[4]!;
  const shareLinks: ShareTrackingLink[] = [
    {
      id: "shr_demo_01",
      token: "trk_demo_amara",
      studentId: demoChild1.id,
      studentName: demoChild1.fullName,
      label: "Auntie Nkechi — Afternoon Pickup",
      expiresAt: new Date(now + 6 * 3600_000).toISOString(),
      active: true,
      createdAt: new Date(now - 3600_000).toISOString(),
    },
    {
      id: "shr_demo_02",
      token: "trk_demo_sibling",
      studentId: demoChild2.id,
      studentName: demoChild2.fullName,
      label: "Family Driver — Morning Run",
      expiresAt: new Date(now + 12 * 3600_000).toISOString(),
      active: true,
      createdAt: new Date(now - 7200_000).toISOString(),
    },
  ];

  const parentAlerts: ParentAlertItem[] = [
    {
      id: "pal_01",
      studentId: demoChild1.id,
      studentName: demoChild1.fullName,
      type: "approaching",
      title: "Bus 01 approaching your stop",
      body: "Admiralty Way Morning Express is 6 minutes from Admiralty Way Stop 2.",
      createdAt: new Date(now - 4 * 60_000).toISOString(),
      read: false,
    },
    {
      id: "pal_02",
      studentId: demoChild1.id,
      studentName: demoChild1.fullName,
      type: "boarded",
      title: "Morning trip started",
      body: `${demoChild1.firstName}'s bus departed Lekki depot on schedule.`,
      createdAt: new Date(now - 18 * 60_000).toISOString(),
      read: false,
    },
    {
      id: "pal_03",
      studentId: demoChild2.id,
      studentName: demoChild2.fullName,
      type: "boarded",
      title: `${demoChild2.firstName} boarded Bus 05`,
      body: "Checked in by bus attendant at Opebi Road Stop 1.",
      createdAt: new Date(now - 42 * 60_000).toISOString(),
      read: true,
    },
    {
      id: "pal_04",
      studentId: demoChild1.id,
      studentName: demoChild1.fullName,
      type: "announcement",
      title: "Drop-off code reminder",
      body: "Have your 4-digit drop-off pass or QR ready at afternoon pickup.",
      createdAt: new Date(now - 3 * 3600_000).toISOString(),
      read: true,
    },
  ];

  const parentPrefs: ParentNotificationPrefs = {
    pushEnabled: true,
    whatsappEnabled: true,
    smsEnabled: false,
    approachingMinutes: 5,
  };

  const passOverrides: Record<string, { code: string; expiresAt: string }> = {
    [demoChild1.id]: {
      code: demoChild1.pickupCode,
      expiresAt: new Date(now + 15 * 60_000).toISOString(),
    },
    [demoChild2.id]: {
      code: demoChild2.pickupCode,
      expiresAt: new Date(now + 15 * 60_000).toISOString(),
    },
  };

  return {
    schools,
    buses,
    drivers,
    attendants,
    routes,
    students,
    guardians,
    trips,
    incidents,
    tickets,
    invoices,
    auditLogs,
    notifications,
    announcements,
    absences,
    pickupPersons,
    shareLinks,
    parentAlerts,
    parentPrefs,
    passOverrides,
    schoolSettings,
    roles,
    users,
    pricing: pricingData as PricingConfig,
  };
}
