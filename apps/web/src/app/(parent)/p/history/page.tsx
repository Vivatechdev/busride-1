"use client";

import React, { useMemo, useState } from "react";
import { Bus, Calendar, Clock } from "lucide-react";
import { useParentChildren, useTrips } from "@busride/api-client";
import { formatDateTime, formatTimeOnly, useTranslation } from "@busride/i18n";
import {
  Badge,
  Card,
  CardContent,
  Input,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
} from "@busride/ui/parent-ui";
import { ParentAppShell } from "@/components/parent-shell";

export default function ParentTripHistoryPage() {
  const { t, i18n } = useTranslation();
  const [selectedChildId, setSelectedChildId] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const { data: childrenRes } = useParentChildren("grd_001");
  const { data: tripsRes, isLoading, isError, refetch } = useTrips({
    date: dateFilter,
    page: 1,
    pageSize: 60,
  });

  const children = childrenRes?.data ?? [];
  const childRouteIds = useMemo(() => {
    if (selectedChildId) {
      const picked = children.find((c) => c.student.id === selectedChildId);
      return picked?.route ? [picked.route.id] : [];
    }
    return children.map((c) => c.route?.id).filter(Boolean) as string[];
  }, [children, selectedChildId]);

  const trips = useMemo(() => {
    const all = tripsRes?.data ?? [];
    if (childRouteIds.length === 0) return all.slice(0, 20);
    const matching = all.filter((tr) => childRouteIds.includes(tr.routeId));
    return (matching.length > 0 ? matching : all).slice(0, 30);
  }, [childRouteIds, tripsRes]);

  return (
    <ParentAppShell>
      <RouteGuard permission="parent:history:view">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("parentHistory.title")}
              </h1>
              <p className="text-sm text-muted-foreground">{t("parentHistory.subtitle")}</p>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <select
                aria-label={t("parentAbsence.childLabel")}
                value={selectedChildId}
                onChange={(e) => setSelectedChildId(e.target.value)}
                className="min-h-[44px] flex-1 rounded-lg border border-input bg-surface px-3 text-xs font-medium text-foreground sm:flex-none"
              >
                <option value="">{t("parentHistory.allChildren")}</option>
                {children.map((c) => (
                  <option key={c.student.id} value={c.student.id}>
                    {c.student.fullName}
                  </option>
                ))}
              </select>
              <Input
                type="date"
                aria-label={t("parentHistory.filterDateAria")}
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="min-h-[44px] w-40 text-xs"
              />
            </div>
          </div>

          <ScreenStateBoundary
            isLoading={isLoading}
            isError={isError}
            isEmpty={trips.length === 0}
            onRetry={() => void refetch()}
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0">
              {trips.map((trip) => (
                <Card key={trip.id} className="min-w-0 overflow-hidden">
                  <CardContent className="space-y-3 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                          <Bus className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-foreground">{trip.busLabel}</p>
                          <p className="flex items-center gap-1 text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {formatDateTime(trip.startedAt, {
                              locale: i18n.language,
                              dateStyle: "medium",
                              timeStyle: undefined,
                            })}
                          </p>
                        </div>
                      </div>
                      {trip.status === "cancelled" ? (
                        <Badge variant="danger">{t("status.cancelled")}</Badge>
                      ) : (
                        <StatusPill status={trip.status} />
                      )}
                    </div>

                    <p className="font-medium text-foreground">
                      {t("parentHistory.routeLabel")}: {trip.routeName}
                    </p>

                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-subtle p-2.5">
                      <div>
                        <span className="text-muted-foreground">{t("parentHistory.boardedAt")}</span>
                        <p className="flex items-center gap-1 font-mono font-semibold text-foreground">
                          <Clock className="h-3 w-3 text-status-ontime" />
                          {formatTimeOnly(trip.startedAt, undefined, i18n.language)}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("parentHistory.droppedAt")}</span>
                        <p className="flex items-center gap-1 font-mono font-semibold text-foreground">
                          <Clock className="h-3 w-3 text-primary" />
                          {trip.endedAt
                            ? formatTimeOnly(trip.endedAt, undefined, i18n.language)
                            : "—"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScreenStateBoundary>
        </div>
      </RouteGuard>
    </ParentAppShell>
  );
}
