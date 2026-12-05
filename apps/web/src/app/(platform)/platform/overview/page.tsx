"use client";

import React from "react";
import Link from "next/link";
import { Activity, Building2, LayoutDashboard, ShieldCheck } from "lucide-react";
import {
  useAuditLogs,
  useLiveBuses,
  useSchools,
} from "@busride/api-client";
import { formatDateTime, useTranslation } from "@busride/i18n";
import {
  AdminShell,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LiveMap,
  RouteGuard,
  ScreenStateBoundary,
  type NavItem,
} from "@busride/ui";

export default function PlatformOverviewPage() {
  const { t, i18n } = useTranslation();
  const { data: schoolsRes, isLoading, isError, refetch } = useSchools({ pageSize: 10 });
  const { data: liveRes } = useLiveBuses();
  const { data: auditRes } = useAuditLogs({ page: 1, pageSize: 6 });

  const buses = liveRes?.data ?? [];

  const platformNav: NavItem[] = [
    {
      href: "/platform/overview",
      label: t("nav.platform.commandCenter"),
      icon: LayoutDashboard,
      active: true,
    },
    { href: "/login", label: t("nav.platform.switchAccess"), icon: Building2 },
    { href: "/", label: t("nav.platform.home"), icon: ShieldCheck },
  ];

  return (
    <AdminShell
      surfaceLabel={t("platformOverview.surfaceLabel")}
      navItems={platformNav}
      renderLink={(item, className, onClick, collapsed) => {
        const Icon = item.icon;
        return (
          <Link
            href={item.href}
            className={className}
            onClick={onClick}
            title={collapsed ? item.label : undefined}
            aria-label={collapsed ? item.label : undefined}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </span>
          </Link>
        );
      }}
    >
      <RouteGuard permission="platform:overview:view">
        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
        >
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("platformOverview.title")}
              </h1>
              <p className="text-sm text-muted-foreground">{t("platformOverview.subtitle")}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("platformOverview.schools")}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-foreground">
                    {schoolsRes?.meta.total ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("platformOverview.activeLiveTrips")}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-primary">{buses.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("platformOverview.auditEvents")}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-foreground">
                    {auditRes?.meta.total ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("platformOverview.ingestHealth")}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-status-ontime">99.9%</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="min-w-0 lg:col-span-2">
                <LiveMap buses={buses} heightClass="h-[340px] sm:h-[380px]" />
              </div>

              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Activity className="h-4 w-4 text-primary" />
                    {t("platformOverview.recentAudit")}
                  </CardTitle>
                  <CardDescription>{t("platformOverview.immutableTrail")}</CardDescription>
                </CardHeader>
                <CardContent className="max-h-[300px] space-y-2.5 overflow-y-auto">
                  {(auditRes?.data ?? []).map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-border p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="truncate text-foreground">{entry.actorName}</strong>
                        <Badge variant="soft">{entry.action}</Badge>
                      </div>
                      <p className="mt-1 text-muted-foreground">{entry.diffSummary}</p>
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                        {formatDateTime(entry.createdAt, {
                          locale: i18n.language,
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </ScreenStateBoundary>
      </RouteGuard>
    </AdminShell>
  );
}
