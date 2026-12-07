export type RoleId =
  | "super_admin"
  | "ops_admin"
  | "support_agent"
  | "finance_admin"
  | "content_editor"
  | "school_owner"
  | "transport_head"
  | "school_viewer"
  | "guardian"
  | "driver"
  | "attendant";

export type SurfaceType = "platform" | "school" | "parent" | "driver";

export type PermissionString = `${string}:${string}`;

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface SingleResponse<T> {
  data: T;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}

export interface ListQueryParams {
  q?: string;
  status?: string;
  schoolId?: string;
  routeId?: string;
  role?: string;
  date?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
}

export interface RoleDefinition {
  id: RoleId;
  name: string;
  surface: SurfaceType;
  description: string;
  memberCount: number;
  permissions: PermissionString[];
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: RoleId;
  surface: SurfaceType;
  schoolId: string | null;
  status: "active" | "invited" | "disabled";
  twoFactorEnabled: boolean;
  lastActiveAt: string;
  linkedStudentIds?: string[];
}

export interface AuthSession {
  token: string;
  user: UserAccount;
  permissions: PermissionString[];
  impersonatedBy?: {
    staffId: string;
    staffName: string;
    reason: string;
  } | null;
}

export type SchoolStatus = "active" | "trial" | "suspended";

export interface School {
  id: string;
  name: string;
  slug: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  status: SchoolStatus;
  planId: "starter" | "growth" | "enterprise";
  busCount: number;
  studentCount: number;
  primaryColor: string;
  logoText: string;
  lat: number;
  lng: number;
  createdAt: string;
}

export type BusLiveStatus = "on_time" | "delayed" | "silent" | "stale" | "completed";

export interface Bus {
  id: string;
  schoolId: string;
  plateNumber: string;
  label: string;
  capacity: number;
  driverId: string | null;
  attendantId: string | null;
  routeId: string | null;
  status: "active" | "maintenance" | "inactive";
  liveStatus: BusLiveStatus;
  lastPingAt: string;
}

export interface Driver {
  id: string;
  schoolId: string;
  name: string;
  phone: string;
  licenseNumber: string;
  complianceScore: number;
  status: "active" | "off_duty" | "suspended";
}

export interface Attendant {
  id: string;
  schoolId: string;
  name: string;
  phone: string;
  status: "active" | "off_duty";
}

export interface RouteStop {
  id: string;
  routeId: string;
  name: string;
  order: number;
  lat: number;
  lng: number;
  scheduledTime: string;
  studentCount: number;
}

export interface Route {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  direction: "morning_pickup" | "afternoon_dropoff";
  busId: string | null;
  stops: RouteStop[];
  studentCount: number;
  estimatedMinutes: number;
}

export interface Student {
  id: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  grade: string;
  routeId: string;
  stopId: string;
  guardianIds: string[];
  pickupCode: string;
  attendanceToday: "boarded" | "dropped" | "absent" | "pending";
  status: "active" | "inactive";
}

export interface Guardian {
  id: string;
  schoolId: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  verified: boolean;
  studentIds: string[];
}

export interface TripPing {
  lat: number;
  lng: number;
  heading: number;
  speedKmh: number;
  recordedAt: string;
}

export interface TripEvent {
  id: string;
  tripId: string;
  type: "started" | "stop_arrived" | "student_boarded" | "student_dropped" | "delayed" | "ended";
  label: string;
  occurredAt: string;
}

export interface Trip {
  id: string;
  schoolId: string;
  routeId: string;
  routeName: string;
  busId: string;
  busLabel: string;
  driverId: string;
  driverName: string;
  status: BusLiveStatus | "cancelled";
  startedAt: string;
  endedAt: string | null;
  etaMinutes: number;
  nextStopName: string;
  boardedCount: number;
  expectedCount: number;
  lastPingAt: string;
  currentPosition: TripPing;
}

export interface LiveBusPosition {
  tripId: string;
  busId: string;
  busLabel: string;
  plateNumber: string;
  schoolId: string;
  schoolName: string;
  routeId: string;
  routeName: string;
  driverName: string;
  status: BusLiveStatus;
  lat: number;
  lng: number;
  heading: number;
  speedKmh: number;
  etaMinutes: number;
  nextStopName: string;
  lastPingAt: string;
  polyline: Array<[number, number]>;
  stops: RouteStop[];
}

export interface Incident {
  id: string;
  schoolId: string;
  tripId: string | null;
  busId: string | null;
  type: "sos" | "delay" | "silent_bus" | "mechanical" | "behavior";
  severity: "critical" | "high" | "medium" | "low";
  status: "open" | "acknowledged" | "resolved";
  title: string;
  description: string;
  assigneeName: string | null;
  notes?: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  schoolId: string;
  subject: string;
  requesterName: string;
  priority: "urgent" | "high" | "normal" | "low";
  status: "open" | "pending" | "resolved";
  createdAt: string;
  updatedAt: string;
}

export type InvoiceStatus = "paid" | "pending" | "overdue" | "refunded";

export interface Invoice {
  id: string;
  schoolId: string;
  schoolName: string;
  invoiceNumber: string;
  planId: "starter" | "growth" | "enterprise";
  amountNgn: number;
  status: InvoiceStatus;
  dueAt: string;
  paidAt: string | null;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: RoleId;
  action: string;
  targetType: string;
  targetId: string;
  reason?: string;
  ipAddress: string;
  diffSummary: string;
  createdAt: string;
}

export interface NotificationLog {
  id: string;
  schoolId: string;
  recipientMasked: string;
  channel: "push" | "whatsapp" | "sms";
  templateKey: string;
  status: "delivered" | "failed" | "queued";
  failureReason?: string;
  sentAt: string;
}

export interface PlanTier {
  id: "starter" | "growth" | "enterprise";
  name: string;
  busRangeLabel: string;
  minBuses: number;
  maxBuses: number | null;
  pricePerBusMonth: number;
  billingCycles: string[];
}

export interface PricingConfig {
  currency: string;
  sampleNotice: string;
  plans: PlanTier[];
  parentPassThrough: {
    pricePerStudentMonth: number;
    pricePerStudentTerm: number;
    schoolSharePercent: number;
  };
  coupon: {
    code: string;
    description: string;
    freeDays: number;
  };
  supportedInvoiceStatuses: InvoiceStatus[];
}

export type SimulatorTriggerAction = "delay" | "silent" | "stale" | "early_end" | "recover";

export interface Announcement {
  id: string;
  schoolId: string;
  title: string;
  body: string;
  audience: "all" | "route" | "grade";
  audienceTarget: string;
  status: "sent" | "scheduled";
  scheduledAt: string;
  deliveredCount: number;
  readCount: number;
  createdAt: string;
}

export interface PickupPerson {
  id: string;
  studentId: string;
  name: string;
  relationship: string;
  phone: string;
  expiresAt: string | null;
  active: boolean;
}

export interface AbsenceRecord {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  grade: string;
  routeId: string;
  routeName: string;
  date: string;
  reason: string;
  reportedBy: string;
  status: "reported" | "acknowledged";
}

export interface StudentDetailResponse {
  student: Student;
  guardians: Guardian[];
  route: Route | null;
  stop: RouteStop | null;
  bus: Bus | null;
  absences: AbsenceRecord[];
  pickupPersons: PickupPerson[];
}

export interface TripReplayDetail {
  trip: Trip;
  route: Route | null;
  pings: TripPing[];
  events: TripEvent[];
}

export interface SchoolSettings {
  schoolId: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  primaryColor: string;
  logoText: string;
  delayThresholdMinutes: number;
  geofenceRadiusMeters: number;
  defaultLanguage: "en" | "pcm" | "ha" | "yo" | "ig";
}

export interface SchoolReportsSummary {
  kpis: {
    avgOnTimePct: number;
    callsAvoidedTotal: number;
    parentActivationPct: number;
    activeRiders: number;
  };
  series: Array<{
    period: string;
    onTimePct: number;
    callsAvoided: number;
    parentActivationPct: number;
  }>;
}

export interface ImportStudentRowInput {
  firstName: string;
  lastName: string;
  grade: string;
  routeId: string;
  stopId: string;
  guardianName: string;
  guardianPhone: string;
}

export interface ParentChildSummary {
  student: Student;
  school: School;
  route: Route | null;
  stop: RouteStop | null;
  bus: Bus | null;
  activeTrip: LiveBusPosition | null;
}

export interface ShareTrackingLink {
  id: string;
  token: string;
  studentId: string;
  studentName: string;
  label: string;
  expiresAt: string;
  active: boolean;
  createdAt: string;
}

export interface PublicTrackingPayload {
  token: string;
  expiresAt: string;
  child: Pick<Student, "id" | "firstName" | "fullName" | "grade">;
  school: Pick<School, "id" | "name" | "primaryColor" | "logoText" | "phone">;
  stop: RouteStop | null;
  liveBus: LiveBusPosition | null;
}

export interface ParentAlertItem {
  id: string;
  studentId: string;
  studentName: string;
  type: "approaching" | "boarded" | "dropped" | "delay" | "announcement";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface ParentNotificationPrefs {
  pushEnabled: boolean;
  whatsappEnabled: boolean;
  smsEnabled: boolean;
  approachingMinutes: number;
}

export interface DropoffPassPayload {
  studentId: string;
  studentName: string;
  grade: string;
  schoolName: string;
  stopName: string;
  code: string;
  qrPayload: string;
  expiresAt: string;
}
