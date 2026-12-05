"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Bus, Clock, MapPin, Navigation, Search } from "lucide-react";
import { useLiveBuses, type BusLiveStatus } from "@busride/api-client";
import { formatRelativePing, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  LiveMap,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";

export default function SchoolLiveMonitorPage() {
  const { t } = useTranslation();
  const schoolId = useActiveSchoolId();
  const { data: liveRes, isLoading, isError, refetch } = useLiveBuses();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);

  const buses = useMemo(() => {
    const all = liveRes?.data ?? [];
    const scoped = all.filter((b) => b.schoolId === schoolId);
    const list = scoped.length > 0 ? scoped : all;
    return list.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          b.busLabel.toLowerCase().includes(q) ||
          b.routeName.toLowerCase().includes(q) ||
          b.driverName.toLowerCase().includes(q) ||
          b.nextStopName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [liveRes, schoolId, search, statusFilter]);

  const activeBus = useMemo(
    () => buses.find((b) => b.tripId === selectedTripId) ?? buses[0] ?? null,
    [buses, selectedTripId],
  );
  const freshness = activeBus ? formatRelativePing(activeBus.lastPingAt, t) : null;
  const effectiveStatus: BusLiveStatus | null = activeBus
    ? freshness?.isStale && activeBus.status === "on_time"
      ? "stale"
      : activeBus.status
    : null;

  return (
    <RouteGuard permission="school:live:view">
      <ScreenStateBoundary
        isLoading={isLoading}
        isError={isError}
        isEmpty={(liveRes?.data ?? []).length === 0}
        onRetry={() => void refetch()}
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("schoolLive.title")}
              </h1>
              <p className="text-sm text-muted-foreground">{t("schoolLive.subtitle")}</p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <div className="relative w-full flex-1 sm:w-56 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("schoolLive.searchPlaceholder")}
                  className="pl-9"
                />
              </div>
              <select
                aria-label={t("schoolLive.filterStatusAria")}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 rounded-lg border border-input bg-surface px-3 text-sm font-medium text-foreground"
              >
                <option value="all">{t("common.allStatuses")}</option>
                <option value="on_time">{t("status.on_time")}</option>
                <option value="delayed">{t("status.delayed")}</option>
                <option value="silent">{t("status.silent")}</option>
                <option value="stale">{t("status.stale")}</option>
                <option value="completed">{t("status.completed")}</option>
              </select>
            </div>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      {t("schoolLive.activeFleetCount", { count: buses.length })}
                    </CardTitle>
                    <CardDescription>{t("schoolLive.activeFleetHint")}</CardDescription>
                  </div>
                  {activeBus && (
                    <Badge variant="soft">
                      {t("schoolLive.focusedPrefix", { bus: activeBus.busLabel })}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="max-h-[280px] overflow-y-auto pt-0">
                {buses.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    {t("schoolLive.noMatch")}
                  </p>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                    {buses.map((bus) => {
                      const selected = activeBus?.tripId === bus.tripId;
                      const ping = formatRelativePing(bus.lastPingAt, t);
                      const effStatus: BusLiveStatus =
                        ping.isStale && bus.status === "on_time" ? "stale" : bus.status;

                      return (
                        <button
                          key={bus.tripId}
                          type="button"
                          onClick={() => setSelectedTripId(bus.tripId)}
                          className={`w-full rounded-xl border p-3.5 text-left transition ${
                            selected
                              ? "border-primary bg-primary-soft shadow-sm"
                              : "border-border bg-surface hover:border-primary/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-foreground">
                              {bus.busLabel} · {bus.plateNumber}
                            </span>
                            <StatusPill status={effStatus} />
                          </div>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {bus.routeName}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between text-xs">
                            <span className="flex items-center gap-1 truncate text-muted-foreground">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                              {bus.nextStopName}
                            </span>
                            <span className="flex shrink-0 items-center gap-1 font-mono font-semibold text-foreground">
                              <Clock className="h-3 w-3 text-muted-foreground" />
                              {bus.etaMinutes}m
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-4">
              <LiveMap
                buses={buses}
                selectedTripId={activeBus?.tripId}
                onSelectBus={(b) => setSelectedTripId(b.tripId)}
                heightClass="h-[420px] md:h-[480px] lg:h-[520px]"
              />

              {activeBus && effectiveStatus && freshness && (
                <Card>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <Bus className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-foreground">
                            {activeBus.busLabel} · {activeBus.plateNumber}
                          </p>
                          <StatusPill status={effectiveStatus} />
                          {effectiveStatus === "delayed" && (
                            <Badge variant="danger">
                              <AlertTriangle className="h-3 w-3" />
                              {t("schoolLive.delayFlagged")}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {activeBus.routeName} ·{" "}
                          {t("schoolLive.driverPrefix", { name: activeBus.driverName })}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6 text-xs">
                      <div>
                        <span className="text-muted-foreground">{t("schoolLive.nextStop")}</span>
                        <p className="font-semibold text-foreground">{activeBus.nextStopName}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("schoolLive.eta")}</span>
                        <p className="font-mono text-sm font-bold text-primary">
                          {activeBus.etaMinutes} min
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("schoolLive.speedSignal")}</span>
                        <p className="flex items-center gap-1 font-semibold text-foreground">
                          <Navigation className="h-3 w-3 text-primary" />
                          {activeBus.speedKmh} km/h · {freshness.label}
                        </p>
                      </div>
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/school/trips/${activeBus.tripId}`}>
                          {t("schoolLive.replayTrip")}
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </ScreenStateBoundary>
    </RouteGuard>
  );
}
