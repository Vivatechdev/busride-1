"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Bus, CalendarX2, MapPin, Route } from "lucide-react";
import {
  useAbsences,
  useIncidents,
  useLiveBuses,
  useStudents,
} from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LiveMap,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";

export default function SchoolOverviewPage() {
  const { t } = useTranslation();
  const schoolId = useActiveSchoolId();
  const { data: liveRes, isLoading, isError, refetch } = useLiveBuses();
  const { data: studentsRes } = useStudents({ schoolId, pageSize: 1 });
  const { data: absencesRes } = useAbsences({ schoolId, pageSize: 100 });
  const { data: incidentsRes } = useIncidents({ schoolId, status: "open", pageSize: 50 });

  const schoolLiveBuses = (liveRes?.data ?? []).filter((b) => b.schoolId === schoolId);
  const displayBuses = schoolLiveBuses.length > 0 ? schoolLiveBuses : liveRes?.data ?? [];
  const onTimeCount = displayBuses.filter((b) => b.status === "on_time").length;
  const onTimePct = displayBuses.length > 0 ? Math.round((onTimeCount / displayBuses.length) * 100) : 100;
  const openAlerts = incidentsRes?.data ?? [];
  const todayAbsences = absencesRes?.meta.total ?? 0;

  return (
    <RouteGuard permission="school:overview:view">
      <ScreenStateBoundary
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
      >
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("schoolOverview.title")}
              </h1>
              <p className="text-sm text-muted-foreground">{t("schoolOverview.subtitle")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href="/school/routes">{t("schoolOverview.manageRoutes")}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/school/live">
                  {t("schoolOverview.openLiveMonitor")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  {t("schoolOverview.activeBuses")}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-foreground">
                  {displayBuses.length}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {studentsRes?.meta.total ?? 0} {t("schoolOverview.registeredRiders").toLowerCase()}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  {t("schoolOverview.onTimeRate")}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-status-ontime">{onTimePct}%</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("schoolOverview.tripsOnSchedule", {
                    onTime: onTimeCount,
                    total: displayBuses.length,
                  })}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <CalendarX2 className="h-3.5 w-3.5 text-primary" />
                  {t("schoolOverview.todaysAbsences")}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-foreground">{todayAbsences}</p>
                <Link href="/school/attendance" className="mt-1 inline-block text-xs font-semibold text-primary hover:underline">
                  {t("schoolOverview.viewBoardingRoster")}
                </Link>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <AlertTriangle className="h-3.5 w-3.5 text-status-silent" />
                  {t("schoolOverview.openAlerts")}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-foreground">{openAlerts.length}</p>
                <Link href="/school/alerts" className="mt-1 inline-block text-xs font-semibold text-primary hover:underline">
                  {t("schoolOverview.reviewIncidents")}
                </Link>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <LiveMap buses={displayBuses} heightClass="h-[340px] sm:h-[380px]" />
            </div>

            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Route className="h-4 w-4 text-primary" />
                  {t("schoolOverview.todaysTrips")}
                </CardTitle>
                <CardDescription>{t("schoolOverview.updated5s")}</CardDescription>
              </CardHeader>
              <CardContent className="max-h-[300px] space-y-2.5 overflow-y-auto">
                {displayBuses.map((bus) => (
                  <Link
                    key={bus.tripId}
                    href={`/school/trips/${bus.tripId}`}
                    className="flex items-center justify-between rounded-xl border border-border p-3 transition hover:border-primary/40 hover:bg-primary-soft/40"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                        <Bus className="h-3.5 w-3.5 text-primary" />
                        {bus.busLabel}
                      </p>
                      <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3 text-primary" />
                        {bus.nextStopName} · {bus.etaMinutes}m
                      </p>
                    </div>
                    <StatusPill status={bus.status} />
                  </Link>
                ))}
                {openAlerts.length > 0 && (
                  <div className="rounded-xl border border-status-silent/25 bg-status-silent-bg p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-status-silent">{t("schoolOverview.latestAlert")}</span>
                      <Badge variant="danger">{openAlerts[0]!.severity}</Badge>
                    </div>
                    <p className="mt-1 text-foreground">{openAlerts[0]!.title}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </ScreenStateBoundary>
    </RouteGuard>
  );
}
