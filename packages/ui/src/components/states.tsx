"use client";

import React from "react";
import { AlertCircle, Inbox, Lock, RefreshCw } from "lucide-react";
import type { PermissionString } from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import { useAuth, useCan } from "../auth/rbac";
import { Button, Card, Skeleton } from "./primitives";

export function LoadingState({ rows = 4 }: { rows?: number }) {
  const { t } = useTranslation();
  return (
    <Card className="p-6" role="status" aria-live="polite">
      <div className="mb-4 flex items-center gap-3">
        <div className="h-3 w-3 animate-ping rounded-full bg-primary" />
        <p className="text-sm font-medium text-foreground">{t("states.loadingTitle")}</p>
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Card className="flex flex-col items-center justify-center p-10 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-foreground">
        {title ?? t("states.emptyTitle")}
      </h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {description ?? t("states.emptyBody")}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Card className="flex flex-col items-center justify-center border-destructive/30 p-10 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-status-silent-bg text-status-silent">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-foreground">
        {title ?? t("states.errorTitle")}
      </h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {description ?? t("states.errorBody")}
      </p>
      {onRetry && (
        <Button className="mt-5" variant="outline" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" />
          {t("common.retry")}
        </Button>
      )}
    </Card>
  );
}

export function NoPermissionState({
  requiredPermission,
}: {
  requiredPermission?: string;
}) {
  const { t } = useTranslation();
  return (
    <Card className="flex flex-col items-center justify-center border-primary/25 p-10 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <Lock className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-foreground">
        {t("states.noPermissionTitle")}
      </h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {t("states.noPermissionBody")}
      </p>
      {requiredPermission && (
        <code className="mt-3 rounded-md bg-muted px-2.5 py-1 font-mono text-xs text-muted-foreground">
          Missing: {requiredPermission}
        </code>
      )}
    </Card>
  );
}

/**
 * Wraps any screen or widget to enforce the 4 mandatory UI states
 * AND respect the Dev Panel's global state forcer.
 */
export function ScreenStateBoundary({
  isLoading,
  isError,
  isEmpty,
  onRetry,
  emptyAction,
  children,
}: {
  isLoading?: boolean;
  isError?: boolean;
  isEmpty?: boolean;
  onRetry?: () => void;
  emptyAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { forcedState, setForcedState } = useAuth();

  if (forcedState === "loading" || isLoading) {
    return <LoadingState />;
  }
  if (forcedState === "no-permission") {
    return <NoPermissionState requiredPermission="forced-by-dev-panel" />;
  }
  if (forcedState === "error" || isError) {
    return (
      <ErrorState
        onRetry={() => {
          setForcedState("normal");
          onRetry?.();
        }}
      />
    );
  }
  if (forcedState === "empty" || isEmpty) {
    return <EmptyState action={emptyAction} />;
  }

  return <>{children}</>;
}

export function RouteGuard({
  permission,
  children,
}: {
  permission: PermissionString;
  children: React.ReactNode;
}) {
  const { isReady, forcedState } = useAuth();
  const allowed = useCan(permission);

  if (!isReady) {
    return <LoadingState rows={5} />;
  }
  if (forcedState === "no-permission" || !allowed) {
    return <NoPermissionState requiredPermission={permission} />;
  }
  return <>{children}</>;
}
