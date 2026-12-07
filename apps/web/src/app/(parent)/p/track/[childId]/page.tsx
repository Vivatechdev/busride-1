"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, MapPin, Navigation, QrCode } from "lucide-react";
import { useParentChildren } from "@busride/api-client";
import { formatRelativePing, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
} from "@busride/ui/parent-ui";
import { LazyLiveMap } from "@/components/lazy-live-map";
import { ParentAppShell } from "@/components/parent-shell";

export default function ParentChildTrackPage() {
  const params = useParams<{ childId: string }>();
  const childId = String(params.childId ?? "stu_001");
  const { t } = useTranslation();
  const { data: childrenRes, isLoading, isError, refetch } = useParentChildren("grd_001");

  const children = childrenRes?.data ?? [];
  const item = children.find((c) => c.student.id === childId) ?? children[0];
  const bus = item?.activeTrip ?? null;
  const freshness = bus ? formatRelativePing(bus.lastPingAt, t) : null;
  const effectiveStatus =
    bus && freshness?.isStale && bus.status === "on_time"
      ? "stale"
      : bus?.status ?? "completed";

  const stops = item?.route?.stops ?? bus?.stops ?? [];
  const nextStopIdx = bus
    ? Math.max(
        0,
        stops.findIndex((s) => s.name === bus.nextStopName),
      )
    : 1;

  return (
    <ParentAppShell>
      <RouteGuard permission="parent:track:view">
        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={!item}
          onRetry={() => void refetch()}
        >
          {item && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="min-h-[44px]" asChild>
                    <Link href="/p/home">
                      <ArrowLeft className="h-4 w-4" />
                      {t("parentTrack.backHome")}
                    </Link>
                  </Button>
                  <h1 className="text-lg font-extrabold text-foreground sm:text-xl">
                    {t("parentTrack.title", { name: item.student.firstName })}
                  </h1>
                </div>

                <Button size="sm" variant="outline" className="min-h-[44px]" asChild>
                  <Link href={`/p/pass/${item.student.id}`}>
                    <QrCode className="h-4 w-4 text-primary" />
                    {t("parentHome.dropoffPassBtn")}
                  </Link>
                </Button>
              </div>

              {/* Multi-child selector pills */}
              {children.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {children.map((c) => (
                    <Button
                      key={c.student.id}
                      size="sm"
                      variant={c.student.id === item.student.id ? "default" : "outline"}
                      className="min-h-[44px]"
                      asChild
                    >
                      <Link href={`/p/track/${c.student.id}`}>{c.student.fullName}</Link>
                    </Button>
                  ))}
                </div>
              )}

              {(freshness?.isStale || effectiveStatus === "silent") && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-status-silent/40 bg-status-silent-bg p-3.5 text-xs text-status-silent">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="font-semibold">
                    {effectiveStatus === "silent"
                      ? t("parentTrack.silentAlert")
                      : t("parentTrack.staleAlert")}
                  </p>
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="min-w-0 space-y-4 lg:col-span-8">
                  <LazyLiveMap buses={bus ? [bus] : []} heightClass="h-[340px] sm:h-[440px]" />

                  <Card>
                    <CardContent className="grid grid-cols-2 gap-3 p-4 text-xs sm:grid-cols-4 [&>*]:min-w-0">
                      <div>
                        <span className="text-muted-foreground">{t("parentHome.arrivingIn")}</span>
                        <p className="font-mono text-base font-extrabold text-primary">
                          {bus ? `${bus.etaMinutes} min` : "—"}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("parentTrack.lastUpdated")}</span>
                        <p className="flex items-center gap-1 truncate font-semibold text-foreground">
                          <Navigation className="h-3 w-3 shrink-0 text-primary" />
                          {freshness?.label ?? t("parentHome.noTripActive")}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("parentTrack.speedLabel")}</span>
                        <p className="font-mono font-semibold text-foreground">
                          {bus ? `${bus.speedKmh} km/h` : "0 km/h"}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("parentTrack.driverLabel")}</span>
                        <p className="truncate font-semibold text-foreground">
                          {bus?.driverName ?? "—"}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="min-w-0 lg:col-span-4">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">{t("parentTrack.stopTimelineTitle")}</CardTitle>
                      {bus && <StatusPill status={effectiveStatus} />}
                    </div>
                    <CardDescription>{item.route?.name ?? "—"}</CardDescription>
                  </CardHeader>
                  <CardContent className="max-h-[420px] space-y-3 overflow-y-auto text-xs">
                    {stops.map((stop, idx) => {
                      const isChildStop = stop.id === item.stop?.id;
                      const isDone = effectiveStatus === "completed" || idx < nextStopIdx;
                      const isCurrent = effectiveStatus !== "completed" && idx === nextStopIdx;
                      return (
                        <div
                          key={stop.id}
                          className={`flex items-center justify-between gap-2 rounded-xl p-2 ${
                            isChildStop ? "border border-primary/30 bg-primary-soft/60" : ""
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                isDone
                                  ? "bg-status-ontime text-white"
                                  : isCurrent
                                    ? "bg-primary text-white"
                                    : "border border-border text-muted-foreground"
                              }`}
                            >
                              {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                            </span>
                            <span className="min-w-0">
                              <span
                                className={`block truncate ${
                                  isCurrent || isChildStop
                                    ? "font-bold text-foreground"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {stop.name}
                              </span>
                              {isChildStop && (
                                <Badge variant="soft" className="mt-0.5 text-[10px]">
                                  <MapPin className="h-2.5 w-2.5" />
                                  {t("parentTrack.assignedStopTag")}
                                </Badge>
                              )}
                            </span>
                          </span>
                          <span className="shrink-0 font-mono text-muted-foreground">
                            {stop.scheduledTime}
                          </span>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </ScreenStateBoundary>
      </RouteGuard>
    </ParentAppShell>
  );
}
