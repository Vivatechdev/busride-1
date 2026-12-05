"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { PlayCircle } from "lucide-react";
import { useBuses, useRoutes, useTrips, type Trip } from "@busride/api-client";
import { formatDateTime, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  DataGrid,
  Input,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
} from "@busride/ui";

type TripRow = Trip & Record<string, unknown>;

export default function SchoolTripsPage() {
  const { t, i18n } = useTranslation();
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [routeFilter, setRouteFilter] = useState("");
  const [busFilter, setBusFilter] = useState("");

  const { data: tripsRes, isLoading, isError, refetch } = useTrips({
    q: search,
    date: dateFilter,
    routeId: routeFilter,
    page: 1,
    pageSize: 200,
  });
  const { data: routesRes } = useRoutes({ pageSize: 100 });
  const { data: busesRes } = useBuses({ pageSize: 100 });

  const routes = routesRes?.data ?? [];
  const buses = busesRes?.data ?? [];

  const rows = useMemo<TripRow[]>(() => {
    const all = (tripsRes?.data ?? []) as TripRow[];
    return busFilter ? all.filter((tr) => tr.busId === busFilter) : all;
  }, [busFilter, tripsRes]);

  const columns = useMemo<ColumnDef<TripRow, unknown>[]>(
    () => [
      {
        accessorKey: "startedAt",
        header: t("schoolTrips.colStarted"),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {formatDateTime(row.original.startedAt, {
              locale: i18n.language,
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </span>
        ),
      },
      { accessorKey: "busLabel", header: t("schoolTrips.colBus") },
      { accessorKey: "routeName", header: t("schoolTrips.colRoute") },
      { accessorKey: "driverName", header: t("schoolTrips.colDriver") },
      {
        accessorKey: "status",
        header: t("schoolTrips.colStatus"),
        cell: ({ row }) =>
          row.original.status === "cancelled" ? (
            <Badge variant="danger">{t("status.cancelled")}</Badge>
          ) : (
            <StatusPill status={row.original.status} />
          ),
      },
      {
        accessorKey: "boardedCount",
        header: t("schoolTrips.colCompliance"),
        cell: ({ row }) => {
          const pct = Math.round(
            (row.original.boardedCount / Math.max(1, row.original.expectedCount)) * 100,
          );
          return (
            <span className="font-mono text-xs font-semibold">
              {row.original.boardedCount}/{row.original.expectedCount} ({pct}%)
            </span>
          );
        },
      },
      {
        id: "replay",
        header: "",
        cell: ({ row }) => (
          <Button size="sm" variant="soft" asChild>
            <Link href={`/school/trips/${row.original.id}`}>
              <PlayCircle className="h-3.5 w-3.5" />
              {t("schoolTrips.replayBtn")}
            </Link>
          </Button>
        ),
      },
    ],
    [i18n.language, t],
  );

  return (
    <RouteGuard permission="trips:view">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {t("schoolTrips.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("schoolTrips.subtitle")}</p>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={rows.length === 0 && !search && !dateFilter && !routeFilter && !busFilter}
          onRetry={() => void refetch()}
        >
          <DataGrid
            data={rows}
            columns={columns}
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder={t("schoolTrips.searchPlaceholder")}
            csvFilename="busride-trip-history.csv"
            filtersSlot={
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="date"
                  aria-label={t("schoolTrips.colStarted")}
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="h-10 w-40 text-xs"
                />
                <select
                  aria-label={t("schoolTrips.colBus")}
                  value={busFilter}
                  onChange={(e) => setBusFilter(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-surface px-3 text-xs font-medium text-foreground"
                >
                  <option value="">{t("schoolTrips.allBuses")}</option>
                  {buses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={t("schoolTrips.colRoute")}
                  value={routeFilter}
                  onChange={(e) => setRouteFilter(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-surface px-3 text-xs font-medium text-foreground"
                >
                  <option value="">{t("schoolTrips.allRoutes")}</option>
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} · {r.name}
                    </option>
                  ))}
                </select>
              </div>
            }
          />
        </ScreenStateBoundary>
      </div>
    </RouteGuard>
  );
}
