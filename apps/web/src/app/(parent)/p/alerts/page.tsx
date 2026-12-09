"use client";

import React from "react";
import { Bell, Check, CheckCheck, CheckCircle2 } from "lucide-react";
import { useMarkParentAlertRead, useParentAlerts } from "@busride/api-client";
import { formatDateTime, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  RouteGuard,
  ScreenStateBoundary,
  toast,
} from "@busride/ui/parent-ui";
import { ParentAppShell } from "@/components/parent-shell";

export default function ParentAlertsPage() {
  const { t, i18n } = useTranslation();
  const { data: res, isLoading, isError, refetch } = useParentAlerts();
  const markRead = useMarkParentAlertRead();

  const alerts = res?.data ?? [];
  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <ParentAppShell>
      <RouteGuard permission="parent:alerts:view">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("parentAlerts.title")}
              </h1>
              <p className="text-sm text-muted-foreground">{t("parentAlerts.subtitle")}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={unreadCount > 0 ? "soft" : "outline"}>
                {unreadCount > 0
                  ? t("parentAlerts.unreadCount", { count: unreadCount })
                  : t("parentAlerts.allRead")}
              </Badge>
              {unreadCount > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="min-h-[44px]"
                  loading={markRead.isPending}
                  onClick={async () => {
                    await markRead.mutateAsync({ id: "mark-all-read" });
                    toast.success(t("parentAlerts.toastMarkedAll"));
                  }}
                >
                  <CheckCheck className="h-4 w-4" />
                  {t("parentAlerts.markAllRead")}
                </Button>
              )}
            </div>
          </div>

          <ScreenStateBoundary
            isLoading={isLoading}
            isError={isError}
            isEmpty={alerts.length === 0}
            onRetry={() => void refetch()}
          >
            <div className="space-y-3">
              {alerts.map((al) => (
                <Card
                  key={al.id}
                  className={al.read ? undefined : "border-primary/40 bg-primary-soft/30"}
                >
                  <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          al.read ? "bg-muted text-muted-foreground" : "bg-primary text-white"
                        }`}
                      >
                        {al.read ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <Bell className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-foreground">{al.title}</p>
                          <Badge variant="outline">{al.studentName}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{al.body}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {formatDateTime(al.createdAt, { locale: i18n.language })}
                        </p>
                      </div>
                    </div>

                    {!al.read && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="min-h-[44px]"
                        disabled={markRead.isPending}
                        onClick={() => void markRead.mutateAsync({ id: al.id, read: true })}
                      >
                        <Check className="h-4 w-4" />
                        {t("parentAlerts.markRead")}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScreenStateBoundary>
        </div>
      </RouteGuard>
    </ParentAppShell>
  );
}
