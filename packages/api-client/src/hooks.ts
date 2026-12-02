import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, buildQueryString } from "./client";
import type {
  AuditLogEntry,
  AuthSession,
  Bus,
  ListQueryParams,
  LiveBusPosition,
  PaginatedResponse,
  PermissionString,
  PricingConfig,
  RoleDefinition,
  RoleId,
  Route,
  School,
  SimulatorTriggerAction,
  SingleResponse,
  Student,
  Trip,
  UserAccount,
} from "./types";

export const queryKeys = {
  schools: (params?: ListQueryParams) => ["schools", params ?? {}] as const,
  buses: (params?: ListQueryParams) => ["buses", params ?? {}] as const,
  routes: (params?: ListQueryParams) => ["routes", params ?? {}] as const,
  students: (params?: ListQueryParams) => ["students", params ?? {}] as const,
  trips: (params?: ListQueryParams) => ["trips", params ?? {}] as const,
  liveBuses: () => ["live-buses"] as const,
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

export function useRoutes(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.routes(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Route>>(`/v1/routes${buildQueryString(params)}`),
  });
}

export function useStudents(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.students(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Student>>(`/v1/students${buildQueryString(params)}`),
  });
}

export function useTrips(params?: ListQueryParams) {
  return useQuery({
    queryKey: queryKeys.trips(params),
    queryFn: () =>
      apiFetch<PaginatedResponse<Trip>>(`/v1/trips${buildQueryString(params)}`),
  });
}

export function useLiveBuses() {
  return useQuery({
    queryKey: queryKeys.liveBuses(),
    queryFn: () => apiFetch<SingleResponse<LiveBusPosition[]>>("/v1/trips/live"),
    refetchInterval: 5000,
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
