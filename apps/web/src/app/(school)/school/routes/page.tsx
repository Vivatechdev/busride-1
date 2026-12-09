"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bus, Clock, MapPin, Plus, Route as RouteIcon, Trash2, Users } from "lucide-react";
import { useBuses, useCreateRoute, useDeleteRecord, useRestoreRecord, useRoutes, type Route } from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Can,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Label,
  RouteGuard,
  ScreenStateBoundary,
  showUndoToast,
  toast,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";
import { triggerNavigationFeedback } from "@/components/navigation-feedback";

export default function SchoolRoutesPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const schoolId = useActiveSchoolId();
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [direction, setDirection] = useState<Route["direction"]>("morning_pickup");
  const [busId, setBusId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Route | null>(null);

  const { data: routesRes, isLoading, isError, refetch } = useRoutes({ q: search, pageSize: 100 });
  const { data: busesRes } = useBuses({ pageSize: 100 });
  const createRoute = useCreateRoute();
  const deleteRoute = useDeleteRecord("routes");
  const restoreRoute = useRestoreRecord("routes");

  const buses = busesRes?.data ?? [];
  const routes = useMemo(() => {
    const all = routesRes?.data ?? [];
    const scoped = all.filter((r) => r.schoolId === schoolId);
    return scoped.length > 0 || search ? scoped : all;
  }, [routesRes, schoolId, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    const res = await createRoute.mutateAsync({
      schoolId,
      name: name.trim(),
      code: code.trim(),
      direction,
      busId: busId || null,
      stops: [
        { name: `${name.trim()} Stop 1`, order: 1, lat: 6.449, lng: 3.475, scheduledTime: "06:30", studentCount: 4 },
        { name: `${name.trim()} Stop 2`, order: 2, lat: 6.453, lng: 3.481, scheduledTime: "06:40", studentCount: 5 },
        { name: "School Main Gate", order: 3, lat: 6.4474, lng: 3.4723, scheduledTime: "06:55", studentCount: 0 },
      ],
    });
    toast.success(t("schoolRoutes.toastCreated", { code: res.data.code }));
    setCreateOpen(false);
    setName("");
    setCode("");
    const target = `/school/routes/${res.data.id}`;
    triggerNavigationFeedback(target);
    router.push(target);
  };

  return (
    <RouteGuard permission="routes:view">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {t("schoolRoutes.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("schoolRoutes.subtitle")}</p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("schoolRoutes.searchPlaceholder")}
              className="w-full flex-1 sm:w-56 sm:flex-none"
            />
            <Can permission="routes:manage">
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                {t("schoolRoutes.createRoute")}
              </Button>
            </Can>
          </div>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={routes.length === 0}
          onRetry={() => void refetch()}
          emptyAction={
            <Can permission="routes:manage">
              <Button onClick={() => setCreateOpen(true)}>
                {t("schoolRoutes.createFirstRoute")}
              </Button>
            </Can>
          }
        >
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {routes.map((route) => {
              const bus = buses.find((b) => b.id === route.busId);
              return (
                <Card
                  key={route.id}
                  className="flex flex-col justify-between transition hover:border-primary/40 hover:shadow-elevated"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="soft">{route.code}</Badge>
                      <span className="text-xs font-medium text-muted-foreground">
                        {route.direction === "morning_pickup"
                          ? t("schoolRoutes.morningPickup")
                          : t("schoolRoutes.afternoonDropoff")}
                      </span>
                    </div>
                    <CardTitle className="pt-2 text-base">{route.name}</CardTitle>
                    <CardDescription className="flex items-center gap-1.5 text-xs">
                      <Bus className="h-3.5 w-3.5 text-primary" />
                      {bus ? `${bus.label} (${bus.plateNumber})` : t("schoolRoutes.noBusAssigned")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-surface-subtle p-3 text-xs">
                      <div>
                        <span className="text-muted-foreground">{t("schoolRoutes.stopsLabel")}</span>
                        <p className="flex items-center gap-1 font-bold text-foreground">
                          <MapPin className="h-3 w-3 text-primary" />
                          {route.stops.length}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("schoolRoutes.ridersLabel")}</span>
                        <p className="flex items-center gap-1 font-bold text-foreground">
                          <Users className="h-3 w-3 text-primary" />
                          {route.studentCount}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("schoolRoutes.durationLabel")}</span>
                        <p className="flex items-center gap-1 font-bold text-foreground">
                          <Clock className="h-3 w-3 text-primary" />
                          {route.estimatedMinutes}m
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" asChild>
                        <Link href={`/school/routes/${route.id}`}>
                          <RouteIcon className="h-4 w-4" />
                          {t("schoolRoutes.openEditor")}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Can permission="routes:manage">
                        <Button
                          variant="outline"
                          size="icon"
                          aria-label={t("common.delete")}
                          className="shrink-0 text-status-silent hover:bg-status-silent-bg"
                          onClick={() => setDeleteTarget(route)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </Can>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScreenStateBoundary>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogTitle>{t("schoolRoutes.modalTitle")}</DialogTitle>
          <DialogDescription>{t("schoolRoutes.modalDesc")}</DialogDescription>

          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="route-name">{t("schoolRoutes.routeName")}</Label>
                <Input
                  id="route-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("schoolRoutes.routeNamePlaceholder")}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="route-code">{t("schoolRoutes.code")}</Label>
                <Input
                  id="route-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="R-19"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="route-dir">{t("schoolRoutes.direction")}</Label>
                <select
                  id="route-dir"
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as Route["direction"])}
                  className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                >
                  <option value="morning_pickup">{t("schoolRoutes.morningPickup")}</option>
                  <option value="afternoon_dropoff">{t("schoolRoutes.afternoonDropoff")}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="route-bus">{t("schoolRoutes.assignBus")}</Label>
                <select
                  id="route-bus"
                  value={busId}
                  onChange={(e) => setBusId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                >
                  <option value="">{t("common.unassigned")}</option>
                  {buses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label} ({b.plateNumber})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" loading={createRoute.isPending}>
                {t("schoolRoutes.createAndEdit")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={t("common.confirmDeleteTitle", { item: deleteTarget?.name ?? "" })}
        description={t("common.confirmDeleteDesc")}
        confirmLabel={t("common.delete")}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const snapshot = { ...deleteTarget } as unknown as Record<string, unknown>;
          const routeTitle = deleteTarget.name;
          await deleteRoute.mutateAsync(deleteTarget.id);
          showUndoToast({
            message: t("common.deleted", { item: routeTitle }),
            undoLabel: t("common.undo"),
            onUndo: async () => {
              await restoreRoute.mutateAsync(snapshot);
              toast.success(t("common.restored", { item: routeTitle }));
            },
          });
        }}
      />
    </RouteGuard>
  );
}
