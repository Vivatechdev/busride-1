"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Bus, Clock, Home, MapPin, Navigation, Settings } from "lucide-react";
import { subscribeLiveFleetStream, useLiveBuses, type LiveBusPosition } from "@busride/api-client";
import { formatMinutesAgo } from "@busride/i18n";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LiveMap,
  ParentShell,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
  type NavItem,
} from "@busride/ui";

const PARENT_NAV: NavItem[] = [
  { href: "/p/home", label: "Home", icon: Home, active: true },
  { href: "/p/home#map", label: "Live", icon: MapPin },
  { href: "/login", label: "Access", icon: Clock },
  { href: "/p/home#alerts", label: "Alerts", icon: Bell },
  { href: "/", label: "Portal", icon: Settings },
];

export default function ParentHomePage() {
  const { data: liveRes, isLoading, isError, refetch } = useLiveBuses();
  const [streamBuses, setStreamBuses] = useState<LiveBusPosition[]>([]);

  useEffect(() => {
    const unsub = subscribeLiveFleetStream({
      onData: (payload) => setStreamBuses(payload.buses),
    });
    return unsub;
  }, []);

  const buses = streamBuses.length > 0 ? streamBuses : liveRes?.data ?? [];
  const childBus = buses[0] ?? null;
  const freshness = childBus ? formatMinutesAgo(childBus.lastPingAt) : null;

  return (
    <ParentShell
      schoolName="Lekki Heights Preparatory"
      navItems={PARENT_NAV}
      renderLink={(item, className) => {
        const Icon = item.icon;
        return (
          <Link href={item.href} className={className}>
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </Link>
        );
      }}
    >
      <RouteGuard permission="parent:home:view">
        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
        >
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                        <Bus className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base">
                          {childBus?.busLabel ?? "Bus 01"} · Morning Pickup
                        </CardTitle>
                        <CardDescription>
                          {childBus?.routeName ?? "Admiralty Way Express"}
                        </CardDescription>
                      </div>
                    </div>
                    <StatusPill status={childBus?.status ?? "on_time"} />
                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                  <div>
                    <span className="text-muted-foreground">Next stop</span>
                    <p className="truncate font-semibold text-foreground">
                      {childBus?.nextStopName ?? "Chevron Stop 3"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Arriving in</span>
                    <p className="font-mono text-sm font-extrabold text-primary">
                      {childBus ? `${childBus.etaMinutes} min` : "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Updated</span>
                    <p className="flex items-center gap-1 font-semibold text-foreground">
                      <Navigation className="h-3 w-3 text-primary" />
                      {freshness?.label ?? "Just now"}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card id="alerts">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Today&apos;s Updates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-muted-foreground">
                  <div className="rounded-xl bg-surface-subtle p-3">
                    <strong className="text-foreground">Trip started:</strong> Driver departed the
                    depot on schedule.
                  </div>
                  <div className="rounded-xl bg-surface-subtle p-3">
                    <strong className="text-foreground">Pickup pass ready:</strong> Use your 4-digit
                    code at afternoon drop-off.
                  </div>
                </CardContent>
              </Card>
            </div>

            <div id="map" className="lg:col-span-7">
              <LiveMap buses={childBus ? [childBus] : []} heightClass="h-[300px] lg:h-[440px]" />
            </div>
          </div>
        </ScreenStateBoundary>
      </RouteGuard>
    </ParentShell>
  );
}
