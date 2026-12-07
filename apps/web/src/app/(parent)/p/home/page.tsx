"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Bus,
  CalendarX2,
  CheckCircle2,
  History,
  MapPin,
  Megaphone,
  Navigation,
  QrCode,
  Settings,
  Users,
} from "lucide-react";
import { useParentAlerts, useParentChildren } from "@busride/api-client";
import { formatRelativePing, formatTimeOnly, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LoadingState,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
} from "@busride/ui/parent-ui";
import { ParentAppShell } from "@/components/parent-shell";

function ParentHomeContent() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "home";
  const { t, i18n } = useTranslation();
  const { data: childrenRes, isLoading, isError, refetch } = useParentChildren("grd_001");
  const { data: alertsRes } = useParentAlerts();

  const children = childrenRes?.data ?? [];
  const alerts = (alertsRes?.data ?? []).slice(0, 4);

  return (
    <ParentAppShell>
      <RouteGuard permission="parent:home:view">
        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={children.length === 0}
          onRetry={() => void refetch()}
        >
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("parentHome.welcomeTitle")}
              </h1>
              <p className="text-sm text-muted-foreground">{t("parentHome.welcomeSubtitle")}</p>
            </div>

            {/* Child Summary Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 [&>*]:min-w-0">
              {children.map((item) => {
                const { student, school, route, stop, bus, activeTrip } = item;
                const freshness = activeTrip
                  ? formatRelativePing(activeTrip.lastPingAt, t)
                  : null;
                const effectiveStatus =
                  activeTrip && freshness?.isStale && activeTrip.status === "on_time"
                    ? "stale"
                    : activeTrip?.status ?? "completed";

                return (
                  <Card key={student.id} className="flex min-w-0 flex-col justify-between overflow-hidden shadow-soft">
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Bus className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="truncate text-base">{student.fullName}</CardTitle>
                            <CardDescription className="truncate">
                              {student.grade} · {school.name}
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge variant={student.attendanceToday === "absent" ? "danger" : "soft"}>
                            {t(`status.${student.attendanceToday}`)}
                          </Badge>
                          {activeTrip && <StatusPill status={effectiveStatus} />}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4 text-xs">
                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-surface-subtle p-3 [&>*]:min-w-0">
                        <div>
                          <span className="text-muted-foreground">{t("parentHome.nextStop")}</span>
                          <p className="truncate font-semibold text-foreground">
                            {activeTrip?.nextStopName ?? stop?.name ?? "—"}
                          </p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">{t("parentHome.arrivingIn")}</span>
                          <p className="font-mono text-sm font-extrabold text-primary">
                            {activeTrip ? `${activeTrip.etaMinutes} min` : "—"}
                          </p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">{t("parentHome.updated")}</span>
                          <p className="flex items-center gap-1 truncate font-semibold text-foreground">
                            <Navigation className="h-3 w-3 shrink-0 text-primary" />
                            {freshness?.label ?? t("parentHome.noTripActive")}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                        <span className="truncate">
                          {t("parentHome.boardedOn")}:{" "}
                          <strong className="text-foreground">
                            {bus ? `${bus.label} · ${bus.plateNumber}` : route?.code ?? "—"}
                          </strong>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <Button className="min-h-[44px]" size="sm" asChild>
                          <Link href={`/p/track/${student.id}`}>
                            <MapPin className="h-4 w-4" />
                            {t("parentHome.liveMapBtn")}
                          </Link>
                        </Button>
                        <Button variant="outline" className="min-h-[44px]" size="sm" asChild>
                          <Link href={`/p/pass/${student.id}`}>
                            <QrCode className="h-4 w-4 text-primary" />
                            {t("parentHome.dropoffPassBtn")}
                          </Link>
                        </Button>
                        <Button variant="soft" className="min-h-[44px]" size="sm" asChild>
                          <Link href={`/p/absence?childId=${student.id}`}>
                            <CalendarX2 className="h-4 w-4" />
                            {t("parentHome.reportAbsenceBtn")}
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Today's Alerts + Quick Navigation */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="min-w-0 lg:col-span-7" id="alerts">
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Bell className="h-4 w-4 text-primary" />
                      {t("parentHome.todaysUpdates")}
                    </CardTitle>
                  </div>
                  <Link
                    href="/p/alerts"
                    className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    {t("parentHome.seeAllAlerts")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs">
                  {alerts.map((al) => (
                    <div
                      key={al.id}
                      className={`flex items-start gap-3 rounded-xl border p-3 ${
                        al.read
                          ? "border-border bg-surface-subtle"
                          : "border-primary/30 bg-primary-soft/60"
                      }`}
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-bold text-foreground">{al.title}</p>
                          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                            {formatTimeOnly(al.createdAt, undefined, i18n.language)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-muted-foreground">{al.body}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="min-w-0 lg:col-span-5">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{t("parentHome.quickLinksTitle")}</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-2.5 text-sm">
                  <Button variant="outline" className="min-h-[44px] justify-between" asChild>
                    <Link href="/p/history">
                      <span className="flex items-center gap-2">
                        <History className="h-4 w-4 text-primary" />
                        {t("parentHome.tripHistoryLink")}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </Button>
                  <Button variant="outline" className="min-h-[44px] justify-between" asChild>
                    <Link href="/p/pickup">
                      <span className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-primary" />
                        {t("parentHome.pickupPersonsLink")}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </Button>
                  <Button variant="outline" className="min-h-[44px] justify-between" asChild>
                    <Link href="/p/announcements">
                      <span className="flex items-center gap-2">
                        <Megaphone className="h-4 w-4 text-primary" />
                        {t("parentHome.announcementsLink")}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </Button>
                  <Button variant="outline" className="min-h-[44px] justify-between" asChild>
                    <Link href="/p/settings">
                      <span className="flex items-center gap-2">
                        <Settings className="h-4 w-4 text-primary" />
                        {t("parentHome.settingsLink")}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>

            {activeTab === "alerts" && (
              <div className="text-center text-xs text-muted-foreground">
                <Link href="/p/alerts" className="font-semibold text-primary underline">
                  {t("parentHome.seeAllAlerts")}
                </Link>
              </div>
            )}
          </div>
        </ScreenStateBoundary>
      </RouteGuard>
    </ParentAppShell>
  );
}

export default function ParentHomePage() {
  return (
    <Suspense fallback={<LoadingState rows={4} />}>
      <ParentHomeContent />
    </Suspense>
  );
}
