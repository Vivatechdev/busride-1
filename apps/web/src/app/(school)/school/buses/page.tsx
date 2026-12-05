"use client";

import React, { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  useAttendants,
  useBuses,
  useCreateBus,
  useDeleteRecord,
  useDrivers,
  useRestoreRecord,
  useRoutes,
  useUpdateBus,
  type Bus,
} from "@busride/api-client";
import { formatDateTime, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Can,
  ConfirmDialog,
  DataGrid,
  Dialog,
  DialogDescription,
  DialogTitle,
  DrawerContent,
  Input,
  Label,
  RouteGuard,
  ScreenStateBoundary,
  StatusPill,
  showUndoToast,
  toast,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";

type BusRow = Bus & Record<string, unknown>;

export default function SchoolBusesPage() {
  const { t, i18n } = useTranslation();
  const schoolId = useActiveSchoolId();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<Bus | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Bus | null>(null);

  const [label, setLabel] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [capacity, setCapacity] = useState(24);
  const [driverId, setDriverId] = useState("");
  const [attendantId, setAttendantId] = useState("");
  const [routeId, setRouteId] = useState("");
  const [status, setStatus] = useState<Bus["status"]>("active");

  const { data: busesRes, isLoading, isError, refetch } = useBuses({
    q: search,
    status: statusFilter,
    pageSize: 100,
  });
  const { data: driversRes } = useDrivers({ pageSize: 100 });
  const { data: attendantsRes } = useAttendants({ pageSize: 100 });
  const { data: routesRes } = useRoutes({ pageSize: 100 });

  const createBus = useCreateBus();
  const updateBus = useUpdateBus();
  const deleteBus = useDeleteRecord("buses");
  const restoreBus = useRestoreRecord("buses");

  const drivers = driversRes?.data ?? [];
  const attendants = attendantsRes?.data ?? [];
  const routes = routesRes?.data ?? [];

  const rows = useMemo<BusRow[]>(() => {
    const all = (busesRes?.data ?? []) as BusRow[];
    const scoped = all.filter((b) => b.schoolId === schoolId);
    return scoped.length > 0 || search || statusFilter ? scoped : all;
  }, [busesRes, schoolId, search, statusFilter]);

  const openCreate = () => {
    setEditingBus(null);
    setLabel(`Bus ${rows.length + 1}`);
    setPlateNumber("LSD-412KJA");
    setCapacity(24);
    setDriverId(drivers[0]?.id ?? "");
    setAttendantId(attendants[0]?.id ?? "");
    setRouteId(routes[0]?.id ?? "");
    setStatus("active");
    setDrawerOpen(true);
  };

  const openEdit = (bus: Bus) => {
    setEditingBus(bus);
    setLabel(bus.label);
    setPlateNumber(bus.plateNumber);
    setCapacity(bus.capacity);
    setDriverId(bus.driverId ?? "");
    setAttendantId(bus.attendantId ?? "");
    setRouteId(bus.routeId ?? "");
    setStatus(bus.status);
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !plateNumber.trim()) {
      toast.error(t("schoolBuses.errRequired"));
      return;
    }

    if (editingBus) {
      await updateBus.mutateAsync({
        id: editingBus.id,
        label: label.trim(),
        plateNumber: plateNumber.trim(),
        capacity: Number(capacity),
        driverId: driverId || null,
        attendantId: attendantId || null,
        routeId: routeId || null,
        status,
      });
      toast.success(t("schoolBuses.toastUpdated", { label }));
    } else {
      await createBus.mutateAsync({
        schoolId,
        label: label.trim(),
        plateNumber: plateNumber.trim(),
        capacity: Number(capacity),
        driverId: driverId || null,
        attendantId: attendantId || null,
        routeId: routeId || null,
        status,
      });
      toast.success(t("schoolBuses.toastAdded", { label }));
    }
    setDrawerOpen(false);
  };

  const columns = useMemo<ColumnDef<BusRow, unknown>[]>(
    () => [
      {
        accessorKey: "label",
        header: t("schoolBuses.colBus"),
        cell: ({ row }) => (
          <div>
            <p className="font-bold text-foreground">{row.original.label}</p>
            <p className="font-mono text-xs text-muted-foreground">{row.original.plateNumber}</p>
          </div>
        ),
      },
      { accessorKey: "capacity", header: t("schoolBuses.colSeats") },
      {
        accessorKey: "driverId",
        header: t("schoolBuses.colDriver"),
        cell: ({ row }) => {
          const d = drivers.find((dr) => dr.id === row.original.driverId);
          return d ? d.name : <span className="text-muted-foreground">{t("common.unassigned")}</span>;
        },
      },
      {
        accessorKey: "attendantId",
        header: t("schoolBuses.colAttendant"),
        cell: ({ row }) => {
          const a = attendants.find((at) => at.id === row.original.attendantId);
          return a ? a.name : <span className="text-muted-foreground">—</span>;
        },
      },
      {
        accessorKey: "routeId",
        header: t("schoolBuses.colRoute"),
        cell: ({ row }) => {
          const r = routes.find((rt) => rt.id === row.original.routeId);
          return r ? (
            <Badge variant="soft">
              {r.code} · {r.name}
            </Badge>
          ) : (
            <span className="text-muted-foreground">{t("common.unassigned")}</span>
          );
        },
      },
      {
        accessorKey: "status",
        header: t("schoolBuses.colStatus"),
        cell: ({ row }) => (
          <Badge variant={row.original.status === "active" ? "soft" : "outline"}>
            {t(`status.${row.original.status}`)}
          </Badge>
        ),
      },
      {
        accessorKey: "liveStatus",
        header: t("schoolBuses.colTelemetry"),
        cell: ({ row }) => <StatusPill status={row.original.liveStatus} />,
      },
      {
        accessorKey: "lastPingAt",
        header: t("schoolBuses.colLastPing"),
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {formatDateTime(row.original.lastPingAt, {
              locale: i18n.language,
              dateStyle: "short",
              timeStyle: "short",
            })}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <Can permission="buses:manage">
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => openEdit(row.original)}>
                <Pencil className="h-3.5 w-3.5" />
                {t("common.edit")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={t("common.delete")}
                className="text-status-silent hover:bg-status-silent-bg"
                onClick={() => setDeleteTarget(row.original)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Can>
        ),
      },
    ],
    [attendants, drivers, i18n.language, routes, t],
  );

  return (
    <RouteGuard permission="buses:view">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {t("schoolBuses.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("schoolBuses.subtitle")}</p>
          </div>
          <Can permission="buses:manage">
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t("schoolBuses.addBus")}
            </Button>
          </Can>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={rows.length === 0 && !search && !statusFilter}
          onRetry={() => void refetch()}
          emptyAction={
            <Can permission="buses:manage">
              <Button onClick={openCreate}>{t("schoolBuses.addFirstBus")}</Button>
            </Can>
          }
        >
          <DataGrid
            data={rows}
            columns={columns}
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder={t("schoolBuses.searchPlaceholder")}
            csvFilename="busride-buses.csv"
            filtersSlot={
              <select
                aria-label={t("schoolBuses.filterStatusAria")}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 rounded-lg border border-input bg-surface px-3 text-sm font-medium text-foreground"
              >
                <option value="">{t("common.allStatuses")}</option>
                <option value="active">{t("status.active")}</option>
                <option value="maintenance">{t("status.maintenance")}</option>
                <option value="inactive">{t("status.inactive")}</option>
              </select>
            }
          />
        </ScreenStateBoundary>
      </div>

      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent>
          <DialogTitle>
            {editingBus
              ? t("schoolBuses.drawerEditTitle", { label: editingBus.label })
              : t("schoolBuses.drawerAddTitle")}
          </DialogTitle>
          <DialogDescription>{t("schoolBuses.drawerDesc")}</DialogDescription>

          <form onSubmit={handleSave} className="mt-6 flex-1 space-y-4 overflow-y-auto pr-1">
            <div className="space-y-1.5">
              <Label htmlFor="bus-label">{t("schoolBuses.labelField")}</Label>
              <Input
                id="bus-label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bus-plate">{t("schoolBuses.plateField")}</Label>
                <Input
                  id="bus-plate"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bus-cap">{t("schoolBuses.capacityField")}</Label>
                <Input
                  id="bus-cap"
                  type="number"
                  min={8}
                  max={64}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bus-driver">{t("schoolBuses.driverField")}</Label>
              <select
                id="bus-driver"
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
              >
                <option value="">{t("common.unassigned")}</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.licenseNumber})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bus-attendant">{t("schoolBuses.attendantField")}</Label>
              <select
                id="bus-attendant"
                value={attendantId}
                onChange={(e) => setAttendantId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
              >
                <option value="">{t("common.none")}</option>
                {attendants.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bus-route">{t("schoolBuses.routeField")}</Label>
              <select
                id="bus-route"
                value={routeId}
                onChange={(e) => setRouteId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
              >
                <option value="">{t("common.unassigned")}</option>
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} · {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bus-status">{t("schoolBuses.statusField")}</Label>
              <select
                id="bus-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as Bus["status"])}
                className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
              >
                <option value="active">{t("status.active")}</option>
                <option value="maintenance">{t("status.maintenance")}</option>
                <option value="inactive">{t("status.inactive")}</option>
              </select>
            </div>

            <p className="rounded-lg bg-primary-soft px-3 py-2 text-xs font-medium text-accent-foreground">
              {t("schoolBuses.auditNotice")}
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDrawerOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={createBus.isPending || updateBus.isPending}>
                {t("schoolBuses.saveBus")}
              </Button>
            </div>
          </form>
        </DrawerContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={t("common.confirmDeleteTitle", { item: deleteTarget?.label ?? "" })}
        description={t("common.confirmDeleteDesc")}
        confirmLabel={t("common.delete")}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const snapshot = { ...deleteTarget } as unknown as Record<string, unknown>;
          const labelText = deleteTarget.label;
          await deleteBus.mutateAsync(deleteTarget.id);
          showUndoToast({
            message: t("common.deleted", { item: labelText }),
            undoLabel: t("common.undo"),
            onUndo: async () => {
              await restoreBus.mutateAsync(snapshot);
              toast.success(t("common.restored", { item: labelText }));
            },
          });
        }}
      />
    </RouteGuard>
  );
}
