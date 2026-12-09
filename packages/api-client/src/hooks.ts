import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, buildQueryString } from "./client";
import type {
  AbsenceRecord,
  Announcement,
  Attendant,
  AuditLogEntry,
  AuthSession,
  Bus,
  Driver,
  DropoffPassPayload,
  ImportStudentRowInput,
  Incident,
  Invoice,
  ListQueryParams,
  LiveBusPosition,
  PaginatedResponse,
  ParentAlertItem,
  ParentChildSummary,
  ParentNotificationPrefs,
  PermissionString,
  PickupPerson,
  PricingConfig,
  PublicTrackingPayload,
  RoleDefinition,
  RoleId,
  Route,
  RouteStop,
  School,
  SchoolReportsSummary,
  SchoolSettings,
  ShareTrackingLink,
  SimulatorTriggerAction,
  SingleResponse,
  Student,
  StudentDetailResponse,
  Trip,
  TripReplayDetail,
  UserAccount,
} from "./types";

export const queryKeys = {
  schools: (params?: ListQueryParams) => ["schools", params ?? {}] as const,
  buses: (params?: ListQueryParams) => ["buses", params ?? {}] as const,
  drivers: (params?: ListQueryParams) => ["drivers", params ?? {}] as const,
  attendants: (params?: ListQueryParams) => ["attendants", params ?? {}] as const,
  routes: (params?: ListQueryParams) => ["routes", params ?? {}] as const,
  routeDetail: (id: string) => ["route", id] as const,
  students: (params?: ListQueryParams) => ["students", params ?? {}] as const,
  studentDetail: (id: string) => ["student", id] as const,
  trips: (params?: ListQueryParams) => ["trips", params ?? {}] as const,
  tripReplay: (id: string) => ["trip-replay", id] as const,
  liveBuses: () => ["live-buses"] as const,
  absences: (params?: ListQueryParams) => ["absences", params ?? {}] as const,
  incidents: (params?: ListQueryParams) => ["incidents", params ?? {}] as const,
  announcements: (params?: ListQueryParams) => ["announcements", params ?? {}] as const,
  invoices: (params?: ListQueryParams) => ["invoices", params ?? {}] as const,
  schoolSettings: (schoolId: string) => ["school-settings", schoolId] as const,
  schoolReports: (schoolId: string, range: string) => ["school-reports", schoolId, range] as const,
  users: (params?: ListQueryParams) => ["users", params ?? {}] as const,
  auditLogs: (params?: ListQueryParams) => ["audit-logs", params ?? {}] as const,
  pricing: () => ["pricing"] as const,
  roles: () => ["roles"] as const,
  demoUsers: () => ["demo-users"] as const,
};

export function useSchools(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.schools(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<School>>(`/v1/schools${buildQueryString(params)}`),
  });
}

export function useBuses(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.buses(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Bus>>(`/v1/buses${buildQueryString(params)}`),
  });
}

export function useCreateBus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<Bus, "id" | "liveStatus" | "lastPingAt">) =>
      apiFetch<SingleResponse<Bus>>("/v1/buses", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["buses"] }),
  });
}

export function useUpdateBus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: Partial<Bus> & { id: string }) =>
      apiFetch<SingleResponse<Bus>>(`/v1/buses/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["buses"] }),
  });
}

export function useDrivers(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.drivers(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Driver>>(`/v1/drivers${buildQueryString(params)}`),
  });
}

export function useCreateDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<Driver, "id" | "complianceScore">) =>
      apiFetch<SingleResponse<Driver>>("/v1/drivers", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["drivers"] }),
  });
}

export function useAttendants(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.attendants(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Attendant>>(`/v1/attendants${buildQueryString(params)}`),
  });
}

export function useCreateAttendant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<Attendant, "id">) =>
      apiFetch<SingleResponse<Attendant>>("/v1/attendants", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["attendants"] }),
  });
}

export function useRoutes(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.routes(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Route>>(`/v1/routes${buildQueryString(params)}`),
  });
}

export function useRoute(id: string) {
  return useQuery({
    queryKey: queryKeys.routeDetail(id),
    queryFn: () => apiFetch<SingleResponse<Route>>(`/v1/routes/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      schoolId: string;
      name: string;
      code: string;
      direction: Route["direction"];
      busId: string | null;
      stops: Array<Omit<RouteStop, "id" | "routeId">>;
    }) =>
      apiFetch<SingleResponse<Route>>("/v1/routes", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["routes"] }),
  });
}

export function useUpdateRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: Partial<Route> & { id: string }) =>
      apiFetch<SingleResponse<Route>>(`/v1/routes/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: (res) => {
      qc.setQueryData(queryKeys.routeDetail(res.data.id), res);
      void qc.invalidateQueries({ queryKey: ["routes"] });
    },
  });
}

export function useStudents(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.students(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Student>>(`/v1/students${buildQueryString(params)}`),
  });
}

export function useStudentDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.studentDetail(id),
    queryFn: () => apiFetch<SingleResponse<StudentDetailResponse>>(`/v1/students/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      schoolId: string;
      firstName: string;
      lastName: string;
      grade: string;
      routeId: string;
      stopId: string;
    }) =>
      apiFetch<SingleResponse<Student>>("/v1/students", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["students"] }),
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: Partial<Student> & { id: string }) =>
      apiFetch<SingleResponse<Student>>(`/v1/students/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ["students"] });
      void qc.invalidateQueries({ queryKey: queryKeys.studentDetail(res.data.id) });
    },
  });
}

export function useImportStudents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { schoolId: string; rows: ImportStudentRowInput[] }) =>
      apiFetch<SingleResponse<{ importedCount: number; students: Student[] }>>(
        "/v1/students/import",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["students"] });
      void qc.invalidateQueries({ queryKey: ["routes"] });
    },
  });
}

export function useTrips(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.trips(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Trip>>(`/v1/trips${buildQueryString(params)}`),
  });
}

export function useTripReplay(id: string) {
  return useQuery({
    queryKey: queryKeys.tripReplay(id),
    queryFn: () => apiFetch<SingleResponse<TripReplayDetail>>(`/v1/trips/${id}/replay`),
    enabled: Boolean(id),
  });
}

export function useLiveBuses() {
  return useQuery({
    queryKey: queryKeys.liveBuses(),
    queryFn: () => apiFetch<SingleResponse<LiveBusPosition[]>>("/v1/trips/live"),
    refetchInterval: 5000,
  });
}

export function useAbsences(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.absences(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<AbsenceRecord>>(`/v1/absences${buildQueryString(params)}`),
  });
}

export function useUpdateAbsence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: Partial<AbsenceRecord> & { id: string }) =>
      apiFetch<SingleResponse<AbsenceRecord>>(`/v1/absences/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["absences"] }),
  });
}

export function useIncidents(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.incidents(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Incident>>(`/v1/incidents${buildQueryString(params)}`),
  });
}

export function useUpdateIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: Partial<Incident> & { id: string }) =>
      apiFetch<SingleResponse<Incident>>(`/v1/incidents/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["incidents"] }),
  });
}

export function useAnnouncements(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.announcements(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Announcement>>(`/v1/announcements${buildQueryString(params)}`),
  });
}

export function useCreateAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      payload: Omit<Announcement, "id" | "deliveredCount" | "readCount" | "createdAt">,
    ) =>
      apiFetch<SingleResponse<Announcement>>("/v1/announcements", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["announcements"] }),
  });
}

export function useInvoices(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.invoices(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Invoice>>(`/v1/invoices${buildQueryString(params)}`),
  });
}

export function useSchoolSettings(schoolId: string) {
  return useQuery({
    queryKey: queryKeys.schoolSettings(schoolId),
    queryFn: () => apiFetch<SingleResponse<SchoolSettings>>(`/v1/schools/${schoolId}/settings`),
    enabled: Boolean(schoolId),
  });
}

export function useUpdateSchoolSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ schoolId, ...patch }: Partial<SchoolSettings> & { schoolId: string }) =>
      apiFetch<SingleResponse<SchoolSettings>>(`/v1/schools/${schoolId}/settings`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: (res) => {
      qc.setQueryData(queryKeys.schoolSettings(res.data.schoolId), res);
      void qc.invalidateQueries({ queryKey: ["schools"] });
    },
  });
}

export function useSchoolReports(schoolId: string, range: "weekly" | "monthly" = "weekly") {
  return useQuery({
    queryKey: queryKeys.schoolReports(schoolId, range),
    queryFn: () =>
      apiFetch<SingleResponse<SchoolReportsSummary>>(
        `/v1/schools/${schoolId}/reports?range=${range}`,
      ),
    enabled: Boolean(schoolId),
  });
}

export function useUsers(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.users(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<UserAccount>>(`/v1/users${buildQueryString(params)}`),
  });
}

export function useInviteSchoolUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      schoolId: string;
      name: string;
      email: string;
      phone: string;
      role: "school_owner" | "transport_head" | "school_viewer";
    }) =>
      apiFetch<SingleResponse<UserAccount>>("/v1/users", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: Partial<UserAccount> & { id: string }) =>
      apiFetch<SingleResponse<UserAccount>>(`/v1/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useAuditLogs(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.auditLogs(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<AuditLogEntry>>(`/v1/audit-logs${buildQueryString(params)}`),
  });
}

export function usePricing() {
  return useQuery({
    queryKey: queryKeys.pricing(),
    queryFn: () => apiFetch<SingleResponse<PricingConfig>>("/v1/pricing"),
  });
}

export function useRoles() {
  return useQuery({
    queryKey: queryKeys.roles(),
    queryFn: () => apiFetch<SingleResponse<RoleDefinition[]>>("/v1/roles"),
  });
}

export function useDemoUsers() {
  return useQuery({
    queryKey: queryKeys.demoUsers(),
    queryFn: () => apiFetch<SingleResponse<UserAccount[]>>("/v1/auth/demo-users"),
  });
}

export function useSwitchDemoUser() {
  return useMutation({
    mutationFn: (payload: { userId: string }) =>
      apiFetch<SingleResponse<AuthSession>>("/v1/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

export function useUpdateRolePermissions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { roleId: RoleId; permissions: PermissionString[] }) =>
      apiFetch<SingleResponse<RoleDefinition>>(`/v1/roles/${payload.roleId}`, {
        method: "PATCH",
        body: JSON.stringify({ permissions: payload.permissions }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.roles() });
    },
  });
}

export function useRevealPii() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      targetType: string;
      targetId: string;
      fieldName: string;
      actorName: string;
      actorRole: RoleId;
    }) =>
      apiFetch<SingleResponse<{ logged: boolean }>>("/v1/audit/reveal", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}

export function useSimulatorTrigger() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { action: SimulatorTriggerAction; tripId?: string }) =>
      apiFetch<SingleResponse<{ buses: LiveBusPosition[] }>>("/v1/simulator/trigger", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      qc.setQueryData<SingleResponse<LiveBusPosition[]>>(queryKeys.liveBuses(), {
        data: res.data.buses,
      });
      void qc.invalidateQueries({ queryKey: ["trips"] });
    },
  });
}

export function useResetMocks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<SingleResponse<{ reset: boolean }>>("/v1/simulator/reset", {
        method: "POST",
      }),
    onSuccess: () => {
      void qc.invalidateQueries();
    },
  });
}

export type DeletableResource =
  | "buses"
  | "drivers"
  | "attendants"
  | "routes"
  | "students"
  | "announcements"
  | "pickup-persons"
  | "share-links";

export function useDeleteRecord(resource: DeletableResource) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<SingleResponse<Record<string, unknown>>>(`/v1/${resource}/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [resource] });
    },
  });
}

export function useRestoreRecord(resource: DeletableResource) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (item: Record<string, unknown>) =>
      apiFetch<SingleResponse<Record<string, unknown>>>("/v1/restore", {
        method: "POST",
        body: JSON.stringify({ resource, item }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [resource] });
    },
  });
}

// Parent PWA hooks
export function usePublicTracking(token: string) {
  return useQuery({
    queryKey: ["public-tracking", token],
    queryFn: () => apiFetch<SingleResponse<PublicTrackingPayload>>(`/v1/track/${token}`),
    enabled: Boolean(token),
    refetchInterval: 5000,
    retry: false,
  });
}

export function useParentChildren(guardianId = "grd_001") {
  return useQuery({
    queryKey: ["parent-children", guardianId],
    queryFn: () =>
      apiFetch<SingleResponse<ParentChildSummary[]>>(
        `/v1/parent/children?guardianId=${encodeURIComponent(guardianId)}`,
      ),
    refetchInterval: 5000,
  });
}

export function useParentAlerts() {
  return useQuery({
    queryKey: ["parent-alerts"],
    queryFn: () => apiFetch<SingleResponse<ParentAlertItem[]>>("/v1/parent/alerts"),
  });
}

export function useMarkParentAlertRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { id: string; read?: boolean }) =>
      apiFetch<SingleResponse<ParentAlertItem | ParentAlertItem[]>>(
        `/v1/parent/alerts/${payload.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ read: payload.read ?? true }),
        },
      ),
    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: ["parent-alerts"] });
      const prev = qc.getQueryData<SingleResponse<ParentAlertItem[]>>(["parent-alerts"]);
      if (prev?.data) {
        const nextRead = payload.read ?? true;
        qc.setQueryData<SingleResponse<ParentAlertItem[]>>(["parent-alerts"], {
          ...prev,
          data: prev.data.map((item) =>
            payload.id === "mark-all-read" || item.id === payload.id
              ? { ...item, read: nextRead }
              : item,
          ),
        });
      }
      return { prev };
    },
    onError: (_err, _payload, ctx) => {
      if (ctx?.prev) {
        qc.setQueryData(["parent-alerts"], ctx.prev);
      }
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["parent-alerts"] });
    },
  });
}

export function useCreateAbsence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      studentId: string;
      dates: string[];
      reason: string;
      reportedBy?: string;
    }) =>
      apiFetch<SingleResponse<AbsenceRecord>>("/v1/absences", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["absences"] });
      void qc.invalidateQueries({ queryKey: ["parent-children"] });
      void qc.invalidateQueries({ queryKey: ["parent-alerts"] });
      void qc.invalidateQueries({ queryKey: ["students"] });
    },
  });
}

export function usePickupPersons(studentId?: string) {
  return useQuery({
    queryKey: ["pickup-persons", studentId ?? "all"],
    queryFn: () =>
      apiFetch<SingleResponse<PickupPerson[]>>(
        studentId ? `/v1/pickup-persons?studentId=${encodeURIComponent(studentId)}` : "/v1/pickup-persons",
      ),
  });
}

export function useCreatePickupPerson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      studentId: string;
      name: string;
      relationship: string;
      phone: string;
      expiresAt?: string | null;
    }) =>
      apiFetch<SingleResponse<PickupPerson>>("/v1/pickup-persons", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["pickup-persons"] });
    },
  });
}

export function useShareLinks() {
  return useQuery({
    queryKey: ["share-links"],
    queryFn: () => apiFetch<SingleResponse<ShareTrackingLink[]>>("/v1/share-links"),
  });
}

export function useCreateShareLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { studentId: string; label: string; hours: number }) =>
      apiFetch<SingleResponse<ShareTrackingLink>>("/v1/share-links", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["share-links"] });
    },
  });
}

export function useDropoffPass(childId: string) {
  return useQuery({
    queryKey: ["dropoff-pass", childId],
    queryFn: () => apiFetch<SingleResponse<DropoffPassPayload>>(`/v1/parent/pass/${childId}`),
    enabled: Boolean(childId),
  });
}

export function useRegenerateDropoffPass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (childId: string) =>
      apiFetch<SingleResponse<DropoffPassPayload>>(`/v1/parent/pass/${childId}/regenerate`, {
        method: "POST",
      }),
    onSuccess: (res, childId) => {
      qc.setQueryData(["dropoff-pass", childId], res);
    },
  });
}

export function useParentPreferences() {
  return useQuery({
    queryKey: ["parent-preferences"],
    queryFn: () => apiFetch<SingleResponse<ParentNotificationPrefs>>("/v1/parent/preferences"),
  });
}

export function useUpdateParentPreferences() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<ParentNotificationPrefs>) =>
      apiFetch<SingleResponse<ParentNotificationPrefs>>("/v1/parent/preferences", {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: (res) => {
      qc.setQueryData(["parent-preferences"], res);
    },
  });
}
