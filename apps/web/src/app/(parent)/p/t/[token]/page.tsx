"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, Bus, Download, Globe, MapPin, Moon, Navigation, Phone, Sun } from "lucide-react";
import { usePublicTracking } from "@busride/api-client";
import { SUPPORTED_LOCALES, formatDateTime, formatRelativePing, useTranslation } from "@busride/i18n";
import {
  Badge,
  BusRideLogo,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ScreenStateBoundary,
  StatusPill,
  useTheme,
} from "@busride/ui/parent-ui";
import { LazyLiveMap } from "@/components/lazy-live-map";
import { hexToHslTriplet, usePwaInstallPrompt } from "@/components/parent-shell";

export default function ParentPublicTrackingPage() {
  const params = useParams<{ token: string }>();
  const token = String(params.token ?? "");
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { data: res, isLoading, isError, refetch } = usePublicTracking(token);
  const { canInstall, triggerInstall } = usePwaInstallPrompt();

  const payload = res?.data;
  const bus = payload?.liveBus ?? null;
  const freshness = bus ? formatRelativePing(bus.lastPingAt, t) : null;
  const effectiveStatus =
    bus && freshness?.isStale && bus.status === "on_time"
      ? "stale"
      : bus?.status ?? "on_time";
  const brandHsl = hexToHslTriplet(payload?.school.primaryColor);

  return (
    <div
      data-school-brand={brandHsl ? "custom" : undefined}
      style={brandHsl ? ({ "--school-brand-hsl": brandHsl } as React.CSSProperties) : undefined}
      className="min-h-screen w-full overflow-x-clip bg-background text-foreground"
    >
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
          <div className="min-w-0">
            <BusRideLogo subtitle={payload?.school.name ?? "BusRide Live"} />
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1.5">
              <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <select
                aria-label={t("common.language")}
                value={i18n.language}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
                className="max-w-[82px] truncate bg-transparent text-xs font-medium text-foreground focus:outline-none sm:max-w-none"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code} className="bg-surface text-foreground">
                    {loc.label}
                  </option>
                ))}
              </select>
            </div>
            <Button
              variant="outline"
              size="icon"
              className="min-h-[44px] min-w-[44px]"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>
            <Button size="sm" variant="outline" className="hidden min-h-[44px] sm:inline-flex" asChild>
              <Link href="/p/login">{t("parentPublicTrack.openParentLogin")}</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-5 pb-12 sm:px-6">
        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={!isLoading && !isError && !payload}
          onRetry={() => void refetch()}
        >
          {payload && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/25 bg-primary-soft px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="soft">{t("parentPublicTrack.badge")}</Badge>
                  <span className="font-bold text-foreground">
                    {payload.child.fullName} ({payload.child.grade})
                  </span>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {t("parentPublicTrack.expiresPrefix")}:{" "}
                  {formatDateTime(payload.expiresAt, {
                    locale: i18n.language,
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </span>
              </div>

              {(freshness?.isStale || effectiveStatus === "silent") && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-status-silent/40 bg-status-silent-bg p-3.5 text-xs text-status-silent">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="font-semibold">{t("parentPublicTrack.staleWarning")}</p>
                </div>
              )}

              <LazyLiveMap buses={bus ? [bus] : []} heightClass="h-[340px] sm:h-[440px]" />

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <Bus className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base">
                          {bus ? `${bus.busLabel} · ${bus.plateNumber}` : payload.school.name}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground">
                          {bus?.routeName ?? payload.stop?.name ?? "—"}
                        </p>
                      </div>
                    </div>
                    <StatusPill status={effectiveStatus} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-surface-subtle p-3 [&>*]:min-w-0">
                    <div>
                      <span className="text-muted-foreground">{t("parentPublicTrack.childStopLabel")}</span>
                      <p className="truncate font-semibold text-foreground">
                        {payload.stop?.name ?? bus?.nextStopName ?? "—"}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("parentHome.arrivingIn")}</span>
                      <p className="font-mono text-sm font-extrabold text-primary">
                        {bus ? `${bus.etaMinutes} min` : "—"}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("parentHome.updated")}</span>
                      <p className="flex items-center gap-1 truncate font-semibold text-foreground">
                        <Navigation className="h-3 w-3 shrink-0 text-primary" />
                        {freshness?.label ?? t("common.justNow")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="h-4 w-4 text-primary" />
                      {t("parentPublicTrack.driverLabel")}:{" "}
                      <strong className="text-foreground">{bus?.driverName ?? "—"}</strong>
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {canInstall && (
                        <Button size="sm" className="min-h-[44px]" onClick={() => void triggerInstall()}>
                          <Download className="h-4 w-4" />
                          {t("pwa.installBtn")}
                        </Button>
                      )}
                      <Button size="sm" variant="outline" className="min-h-[44px]" asChild>
                        <a href={`tel:${payload.school.phone}`}>
                          <Phone className="h-4 w-4" />
                          {t("parentPublicTrack.callSchool")}
                        </a>
                      </Button>
                      <Button size="sm" variant="soft" className="min-h-[44px]" asChild>
                        <Link href="/p/login">{t("parentPublicTrack.openParentLogin")}</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </ScreenStateBoundary>
      </main>
    </div>
  );
}
