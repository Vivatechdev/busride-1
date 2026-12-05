"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bell,
  Bus,
  Check,
  CheckCircle2,
  Clock,
  Home,
  MapPin,
  Navigation,
  Settings,
} from "lucide-react";
import { useLiveBuses } from "@busride/api-client";
import { formatRelativePing, useTranslation } from "@busride/i18n";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LiveMap,
  LoadingState,
  ParentShell,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
  type NavItem,
} from "@busride/ui";

function ParentHomeContent() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "home";
  const { t } = useTranslation();
  const { data: liveRes, isLoading, isError, refetch } = useLiveBuses();

  const buses = liveRes?.data ?? [];
  const childBus = buses[0] ?? null;
  const freshness = childBus ? formatRelativePing(childBus.lastPingAt, t) : null;
  const effectiveStatus =
    childBus && freshness?.isStale && childBus.status === "on_time"
      ? "stale"
      : childBus?.status ?? "on_time";

  const nextStopIndex = childBus
    ? Math.max(
        0,
        childBus.stops.findIndex((s) => s.name === childBus.nextStopName),
      )
    : 1;

  const parentNav: NavItem[] = [
    { href: "/p/home", label: t("nav.parent.home"), icon: Home, active: activeTab === "home" },
    { href: "/p/home?tab=live", label: t("nav.parent.track"), icon: MapPin, active: activeTab === "live" },
    { href: "/login", label: t("nav.parent.access"), icon: Clock },
    { href: "/p/home?tab=alerts", label: t("nav.parent.alerts"), icon: Bell, active: activeTab === "alerts" },
    { href: "/", label: t("nav.parent.portal"), icon: Settings },
  ];

  const sampleAlerts = [
    {
      id: "alrt-1",
      title: t("parentHome.update1Label"),
      body: t("parentHome.update1Body"),
      time: "07:05",
      unread: true,
    },
    {
      id: "alrt-2",
      title: t("parentHome.update2Label"),
      body: t("parentHome.update2Body"),
      time: "07:12",
      unread: false,
    },
  ];

  return (
    <ParentShell
      schoolName="Lekki Heights Preparatory"
      navItems={parentNav}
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
          {activeTab === "live" ? (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-8">
                <LiveMap buses={childBus ? [childBus] : []} heightClass="h-[360px] sm:h-[420px] lg:h-[520px]" />
              </div>
              <Card className="min-w-0 lg:col-span-4">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      {childBus?.busLabel ?? "Bus 01"}
                    </CardTitle>
                    <StatusPill status={effectiveStatus} />
                  </div>
                  <CardDescription>{childBus?.routeName ?? "Admiralty Way Express"}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-subtle p-3 text-xs">
                    <div>
                      <span className="text-muted-foreground">{t("parentHome.arrivingIn")}</span>
                      <p className="font-mono text-sm font-extrabold text-primary">
                        {childBus ? `${childBus.etaMinutes} min` : "—"}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("parentHome.updated")}</span>
                      <p className="font-semibold text-foreground">
                        {freshness?.label ?? t("common.justNow")}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {(childBus?.stops ?? []).slice(0, 6).map((stop, idx) => {
                      const isDone = effectiveStatus === "completed" || idx < nextStopIndex;
                      const isCurrent = effectiveStatus !== "completed" && idx === nextStopIndex;
                      return (
                        <div key={stop.id} className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-medium text-foreground">
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                                isDone
                                  ? "bg-status-ontime text-white"
                                  : isCurrent
                                    ? "bg-primary text-white"
                                    : "border border-border text-muted-foreground"
                              }`}
                            >
                              {isDone ? <Check className="h-3 w-3" /> : idx + 1}
                            </span>
                            <span className={isCurrent ? "font-bold text-foreground" : "text-muted-foreground"}>
                              {stop.name}
                            </span>
                          </span>
                          <span className="font-mono text-muted-foreground">{stop.scheduledTime}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : activeTab === "alerts" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-extrabold text-foreground">
                  {t("parentHome.todaysUpdates")}
                </h1>
                <Badge variant="soft">{sampleAlerts.length}</Badge>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {sampleAlerts.map((alert) => (
                  <Card key={alert.id}>
                    <CardContent className="flex items-start gap-3 p-4">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-foreground">{alert.title}</p>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {alert.time}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">{alert.body}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="min-w-0 space-y-4 lg:col-span-5">
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                          <Bus className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <CardTitle className="truncate text-base">
                            {childBus?.busLabel ?? "Bus 01"} · {t("parentHome.morningPickup")}
                          </CardTitle>
                          <CardDescription className="truncate">
                            {childBus?.routeName ?? "Admiralty Way Express"}
                          </CardDescription>
                        </div>
                      </div>
                      <StatusPill status={effectiveStatus} />
                    </div>
                  </CardHeader>
                  <CardContent className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs [&>*]:min-w-0">
                    <div>
                      <span className="text-muted-foreground">{t("parentHome.nextStop")}</span>
                      <p className="truncate font-semibold text-foreground">
                        {childBus?.nextStopName ?? "Chevron Stop 3"}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("parentHome.arrivingIn")}</span>
                      <p className="font-mono text-sm font-extrabold text-primary">
                        {childBus ? `${childBus.etaMinutes} min` : "—"}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("parentHome.updated")}</span>
                      <p className="flex items-center gap-1 font-semibold text-foreground">
                        <Navigation className="h-3 w-3 text-primary" />
                        {freshness?.label ?? t("common.justNow")}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card id="alerts">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{t("parentHome.todaysUpdates")}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs text-muted-foreground">
                    {sampleAlerts.map((alert) => (
                      <div key={alert.id} className="rounded-xl bg-surface-subtle p-3">
                        <strong className="text-foreground">{alert.title}</strong> {alert.body}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              <div id="map" className="min-w-0 lg:col-span-7">
                <LiveMap buses={childBus ? [childBus] : []} heightClass="h-[300px] lg:h-[440px]" />
              </div>
            </div>
          )}
        </ScreenStateBoundary>
      </RouteGuard>
    </ParentShell>
  );
}

export default function ParentHomePage() {
  return (
    <Suspense fallback={<LoadingState rows={4} />}>
      <ParentHomeContent />
    </Suspense>
  );
}
