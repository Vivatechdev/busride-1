"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  setApiToken,
  useDemoUsers,
  useRoles,
  useSwitchDemoUser,
  type AuthSession,
  type PermissionString,
  type RoleId,
  type UserAccount,
} from "@busride/api-client";

export type ForcedScreenState = "normal" | "loading" | "empty" | "error" | "no-permission";

interface AuthContextValue {
  session: AuthSession | null;
  user: UserAccount | null;
  demoUsers: UserAccount[];
  isReady: boolean;
  forcedState: ForcedScreenState;
  setForcedState: (state: ForcedScreenState) => void;
  switchUser: (userId: string) => Promise<void>;
  signOut: () => void;
  can: (permission: PermissionString) => boolean;
  startImpersonation: (targetUser: UserAccount, reason: string) => void;
  stopImpersonation: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [previousStaff, setPreviousStaff] = useState<AuthSession | null>(null);
  const [forcedState, setForcedState] = useState<ForcedScreenState>("normal");
  const { data: demoUsersRes, isSuccess: demoLoaded } = useDemoUsers();
  const { data: rolesRes } = useRoles();
  const switchMutation = useSwitchDemoUser();

  const demoUsers = useMemo(() => demoUsersRes?.data ?? [], [demoUsersRes]);
  const roles = useMemo(() => rolesRes?.data ?? [], [rolesRes]);

  const switchUser = useCallback(
    async (userId: string) => {
      const res = await switchMutation.mutateAsync({ userId });
      setApiToken(res.data.token);
      setSession(res.data);
      setPreviousStaff(null);
    },
    [switchMutation],
  );

  // Auto-sign-in as super_admin for Phase 0 developer convenience once mocks are ready
  useEffect(() => {
    if (!session && demoLoaded && demoUsers.length > 0 && !switchMutation.isPending) {
      const first = demoUsers[0]!;
      const roleDef = roles.find((r) => r.id === first.role);
      const bootstrapToken = `mock-jwt-${first.id}`;
      setApiToken(bootstrapToken);
      setSession({
        token: bootstrapToken,
        user: first,
        permissions: roleDef?.permissions ?? [],
        impersonatedBy: null,
      });
    }
  }, [demoLoaded, demoUsers, roles, session, switchMutation.isPending]);

  // Keep current session permissions synced if role editor modifies them live
  const effectivePermissions = useMemo(() => {
    if (!session) return [];
    const liveRole = roles.find((r) => r.id === session.user.role);
    return liveRole ? liveRole.permissions : session.permissions;
  }, [roles, session]);

  const can = useCallback(
    (permission: PermissionString) => {
      if (!session) return false;
      return effectivePermissions.includes(permission);
    },
    [effectivePermissions, session],
  );

  const signOut = useCallback(() => {
    setApiToken(null);
    setSession(null);
    setPreviousStaff(null);
  }, []);

  const startImpersonation = useCallback(
    (targetUser: UserAccount, reason: string) => {
      if (!session) return;
      const targetRole = roles.find((r) => r.id === targetUser.role);
      setPreviousStaff(session);
      setSession({
        token: `impersonated-${targetUser.id}`,
        user: targetUser,
        permissions: targetRole?.permissions ?? [],
        impersonatedBy: {
          staffId: session.user.id,
          staffName: session.user.name,
          reason,
        },
      });
    },
    [roles, session],
  );

  const stopImpersonation = useCallback(() => {
    if (previousStaff) {
      setApiToken(previousStaff.token);
      setSession(previousStaff);
      setPreviousStaff(null);
    }
  }, [previousStaff]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session: session ? { ...session, permissions: effectivePermissions } : null,
      user: session?.user ?? null,
      demoUsers,
      isReady: Boolean(session),
      forcedState,
      setForcedState,
      switchUser,
      signOut,
      can,
      startImpersonation,
      stopImpersonation,
    }),
    [
      can,
      demoUsers,
      effectivePermissions,
      forcedState,
      session,
      signOut,
      startImpersonation,
      stopImpersonation,
      switchUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}

export function useCan(permission: PermissionString): boolean {
  const { can } = useAuth();
  return can(permission);
}

export function Can({
  permission,
  fallback = null,
  children,
}: {
  permission: PermissionString;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}) {
  const allowed = useCan(permission);
  return <>{allowed ? children : fallback}</>;
}

export function getHomeRouteForRole(role: RoleId): string {
  if (role === "guardian") return "/p/home";
  if (role === "school_owner" || role === "transport_head" || role === "school_viewer") {
    return "/school/overview";
  }
  return "/platform/overview";
}
