"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bus, LayoutDashboard, MapPin, Route, Users } from "lucide-react";
import {
  subscribeLiveFleetStream,
  useBuses,
  useLiveBuses,
  useStudents,
  type LiveBusPosition,
} from "@busride/api-client";
import {
  AdminShell,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LiveMap,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
  type NavItem,
} from "@busride/ui";

const SCHOOL_NAV: NavItem[] = [
  { href: "/school/overview", label: "Overview", icon: LayoutDashboard, active: true },
  { href: "/login", label: "Switch access", icon: Users },
  { href: "/", label: "BusRide Home", icon: Bus },
];

export default function SchoolOverviewPage() {
  const { data: liveRes, isLoading, isError, refetch } = useLiveBuses();
  const { data: busesRes } = useBuses({ schoolId: "sch_lagos_prep", pageSize: 24 });
  const { data: studentsRes } = useStudents({ schoolId: "sch_lagos_prep", pageSize: 1 });
  const [streamBuses, setStreamBuses] = useState<LiveBusPosition[]>([]);

  useEffect(() => {
    const unsub = subscribeLiveFleetStream({
      onData: (payload) => setStreamBuses(payload.buses),
    });
    return unsub;
  }, []);

  const liveBuses = streamBuses.length > 0 ? streamBuses : liveRes?.data ?? [];

  return (
    <AdminShell
      surfaceLabel="Lekki Heights · School Portal"
      navItems={SCHOOL_NAV}
      renderLink={(item, className, onClick) => {
        const Icon = item.icon;
        return (
          <Link href={item.href} className={className} onClick={onClick}>
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </span>
          </Link>
        );
      }}
    >
      <RouteGuard permission="school:overview:view">
        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
        >
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                Morning Transport Overview
              </h1>
              <p className="text-sm text-muted-foreground">
                Live bus status, active routes, and student boarding counts for today.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">Active Buses</p>
                  <p className="mt-1 text-2xl font-extrabold text-foreground">
                    {liveBuses.length}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">Fleet Assigned</p>
                  <p className="mt-1 text-2xl font-extrabold text-foreground">
                    {busesRes?.meta.total ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">Registered Riders</p>
                  <p className="mt-1 text-2xl font-extrabold text-foreground">
                    {studentsRes?.meta.total ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">On-Time Rate</p>
                  <p className="mt-1 text-2xl font-extrabold text-status-ontime">94%</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <LiveMap buses={liveBuses} heightClass="h-[380px]" />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Route className="h-4 w-4 text-primary" />
                    Today&apos;s Active Trips
                  </CardTitle>
                  <CardDescription>Updated every 5 seconds</CardDescription>
                </CardHeader>
                <CardContent className="max-h-[300px] space-y-2.5 overflow-y-auto">
                  {liveBuses.map((bus) => (
                    <div
                      key={bus.tripId}
                      className="flex items-center justify-between rounded-xl border border-border p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground">{bus.busLabel}</p>
                        <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3 text-primary" />
                          {bus.nextStopName} · {bus.etaMinutes}m
                        </p>
                      </div>
                      <StatusPill status={bus.status} />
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
