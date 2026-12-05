"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Pause, Play, RotateCcw } from "lucide-react";
import { useTripReplay, type LiveBusPosition } from "@busride/api-client";
import { formatTimeOnly, useTranslation } from "@busride/i18n";
import {
  AreaTrendChart,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartCard,
  LiveMap,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
} from "@busride/ui";

export default function SchoolTripReplayPage() {
  const { t, i18n } = useTranslation();
  const params = useParams<{ id: string }>();
  const tripId = String(params.id ?? "");
  const { data: res, isLoading, isError, refetch } = useTripReplay(tripId);
  const replay = res?.data;

  const [pingIdx, setPingIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2 | 4>(1);

  const pings = replay?.pings ?? [];
  const currentPing = pings[Math.min(pingIdx, Math.max(0, pings.length - 1))];

  useEffect(() => {
    if (!playing || pings.length <= 1) return;
    const intervalMs = Math.round(900 / speedMultiplier);
    const timer = setInterval(() => {
      setPingIdx((prev) => {
        if (prev >= pings.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [playing, pings.length, speedMultiplier]);

  const replayBus = useMemo<LiveBusPosition[]>(() => {
    if (!replay || !currentPing) return [];
    const stops = replay.route?.stops ?? [];
    const nextStop =
      stops[Math.min(stops.length - 1, Math.floor((pingIdx / Math.max(1, pings.length)) * stops.length))];

    return [
      {
        tripId: replay.trip.id,
        busId: replay.trip.busId,
        busLabel: replay.trip.busLabel,
        plateNumber: "REPLAY",
        schoolId: replay.trip.schoolId,
        schoolName: replay.trip.routeName,
        routeId: replay.trip.routeId,
        routeName: replay.trip.routeName,
        driverName: replay.trip.driverName,
        status: replay.trip.status === "cancelled" ? "silent" : replay.trip.status,
        lat: currentPing.lat,
        lng: currentPing.lng,
        heading: currentPing.heading,
        speedKmh: currentPing.speedKmh,
        etaMinutes: Math.max(
          0,
          Math.round(((pings.length - 1 - pingIdx) / Math.max(1, pings.length)) * 32),
        ),
        nextStopName: nextStop?.name ?? replay.trip.nextStopName,
        lastPingAt: currentPing.recordedAt,
        polyline: stops.map((s) => [s.lat, s.lng]),
        stops,
      },
    ];
  }, [currentPing, pingIdx, pings.length, replay]);

  const speedChartData = useMemo(
    () =>
      pings.map((p, idx) => ({
        time: formatTimeOnly(p.recordedAt, undefined, i18n.language),
        speed: p.speedKmh,
        idx,
      })),
    [i18n.language, pings],
  );

  return (
    <RouteGuard permission="trips:view">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/school/trips">
                <ArrowLeft className="h-4 w-4" />
                {t("schoolTripReplay.backTrips")}
              </Link>
            </Button>
            <div>
              <h1 className="text-xl font-extrabold text-foreground">
                {t("schoolTripReplay.titlePrefix", {
                  label: replay?.trip.busLabel ?? tripId,
                })}
              </h1>
              <p className="text-xs text-muted-foreground">
                {replay
                  ? t("schoolTripReplay.driverPrefix", {
                      route: replay.trip.routeName,
                      driver: replay.trip.driverName,
                    })
                  : ""}
              </p>
            </div>
          </div>
          {replay && replay.trip.status !== "cancelled" && (
            <StatusPill status={replay.trip.status} />
          )}
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={!replay}
          onRetry={() => void refetch()}
        >
          {replay && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Replay Map + Scrubber Controls */}
                <div className="min-w-0 space-y-4 lg:col-span-8">
                  <LiveMap buses={replayBus} heightClass="h-[340px] sm:h-[380px] lg:h-[440px]" />

                  <Card>
                    <CardContent className="space-y-3 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => {
                              if (pingIdx >= pings.length - 1) setPingIdx(0);
                              setPlaying((p) => !p);
                            }}
                          >
                            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                            {playing ? t("schoolTripReplay.pause") : t("schoolTripReplay.playReplay")}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setPlaying(false);
                              setPingIdx(0);
                            }}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {t("schoolTripReplay.restart")}
                          </Button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {([1, 2, 4] as const).map((spd) => (
                            <Button
                              key={spd}
                              size="sm"
                              variant={speedMultiplier === spd ? "default" : "outline"}
                              onClick={() => setSpeedMultiplier(spd)}
                            >
                              {spd}x
                            </Button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-mono text-muted-foreground">
                          {currentPing
                            ? formatTimeOnly(currentPing.recordedAt, undefined, i18n.language)
                            : "—"}
                        </span>
                        <input
                          type="range"
                          aria-label={t("schoolTripReplay.scrubAria")}
                          min={0}
                          max={Math.max(0, pings.length - 1)}
                          value={pingIdx}
                          onChange={(e) => {
                            setPlaying(false);
                            setPingIdx(Number(e.target.value));
                          }}
                          className="h-2 flex-1 accent-orange-500"
                        />
                        <Badge variant="soft">
                          {currentPing ? `${currentPing.speedKmh} km/h` : "0 km/h"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Boarding & Stop Event Timeline */}
                <Card className="min-w-0 lg:col-span-4">
                  <CardHeader>
                    <CardTitle className="text-base">
                      {t("schoolTripReplay.timelineTitle")}
                    </CardTitle>
                    <CardDescription>
                      {t("schoolTripReplay.ridersRecorded", {
                        boarded: replay.trip.boardedCount,
                        expected: replay.trip.expectedCount,
                      })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="max-h-[480px] space-y-3 overflow-y-auto text-xs">
                    {replay.events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start justify-between gap-2 rounded-xl border border-border p-3"
                      >
                        <div className="space-y-1">
                          <Badge
                            variant={
                              ev.type === "delayed"
                                ? "danger"
                                : ev.type === "student_boarded" || ev.type === "student_dropped"
                                  ? "soft"
                                  : "outline"
                            }
                          >
                            {ev.type.replace("_", " ")}
                          </Badge>
                          <p className="font-medium text-foreground">{ev.label}</p>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                          {formatTimeOnly(ev.occurredAt, undefined, i18n.language)}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              <ChartCard
                title={t("schoolTripReplay.speedChartTitle")}
                description={t("schoolTripReplay.speedChartDesc")}
              >
                <AreaTrendChart data={speedChartData} xKey="time" yKey="speed" seriesLabel="km/h" />
              </ChartCard>
            </div>
          )}
        </ScreenStateBoundary>
      </div>
    </RouteGuard>
  );
}
