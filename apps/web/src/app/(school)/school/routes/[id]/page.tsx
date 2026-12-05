"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, GripVertical, Plus, Save, Trash2 } from "lucide-react";
import {
  useRoute,
  useStudents,
  useUpdateRoute,
  useUpdateStudent,
  type LiveBusPosition,
  type RouteStop,
} from "@busride/api-client";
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
  Input,
  Label,
  LiveMap,
  RouteGuard,
  ScreenStateBoundary,
  showUndoToast,
  toast,
  useCan,
} from "@busride/ui";

export default function SchoolRouteEditorPage() {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const routeId = String(params.id ?? "");
  const canEdit = useCan("routes:manage");

  const { data: routeRes, isLoading, isError, refetch } = useRoute(routeId);
  const { data: studentsRes } = useStudents({ pageSize: 100 });
  const updateRoute = useUpdateRoute();
  const updateStudent = useUpdateStudent();

  const [stops, setStops] = useState<RouteStop[]>([]);
  const [routeName, setRouteName] = useState("");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [newStopName, setNewStopName] = useState("");
  const [newStopTime, setNewStopTime] = useState("07:10");
  const [removeStopTarget, setRemoveStopTarget] = useState<{ stop: RouteStop; index: number } | null>(null);

  useEffect(() => {
    if (routeRes?.data) {
      setRouteName(routeRes.data.name);
      setStops(routeRes.data.stops);
    }
  }, [routeRes]);

  const routeStudents = useMemo(
    () => (studentsRes?.data ?? []).filter((s) => s.routeId === routeId),
    [routeId, studentsRes],
  );

  // Build preview LiveBusPosition so LiveMap renders the route line and stop markers live
  const mapPreviewBuses = useMemo<LiveBusPosition[]>(() => {
    if (!routeRes?.data || stops.length === 0) return [];
    const first = stops[0]!;
    return [
      {
        tripId: `preview_${routeRes.data.id}`,
        busId: routeRes.data.busId ?? "bus_preview",
        busLabel: routeRes.data.code,
        plateNumber: "ROUTE",
        schoolId: routeRes.data.schoolId,
        schoolName: "Route Preview",
        routeId: routeRes.data.id,
        routeName,
        driverName: "Route Editor",
        status: "on_time",
        lat: first.lat,
        lng: first.lng,
        heading: 45,
        speedKmh: 0,
        etaMinutes: routeRes.data.estimatedMinutes,
        nextStopName: stops[1]?.name ?? first.name,
        lastPingAt: new Date().toISOString(),
        polyline: stops.map((s) => [s.lat, s.lng]),
        stops,
      },
    ];
  }, [routeName, routeRes, stops]);

  const moveStop = (from: number, to: number) => {
    if (to < 0 || to >= stops.length || from === to) return;
    const next = [...stops];
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(to, 0, moved);
    setStops(next.map((s, idx) => ({ ...s, order: idx + 1 })));
  };

  const addStop = () => {
    if (!newStopName.trim()) return;
    const last = stops[stops.length - 1];
    const created: RouteStop = {
      id: `${routeId}_stp_${Date.now()}`,
      routeId,
      name: newStopName.trim(),
      order: stops.length + 1,
      lat: Number(((last?.lat ?? 6.45) + 0.004).toFixed(6)),
      lng: Number(((last?.lng ?? 3.47) + 0.004).toFixed(6)),
      scheduledTime: newStopTime,
      studentCount: 0,
    };
    setStops((prev) => [...prev, created]);
    setNewStopName("");
  };

  const handleSaveRoute = async () => {
    await updateRoute.mutateAsync({
      id: routeId,
      name: routeName,
      stops,
    });
    toast.success(t("schoolRouteEditor.toastSaved"));
  };

  const handleAssignStudentStop = async (studentId: string, nextStopId: string) => {
    await updateStudent.mutateAsync({ id: studentId, stopId: nextStopId });
    toast.success(t("schoolRouteEditor.toastStudentAssigned"));
  };

  return (
    <RouteGuard permission="routes:view">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/school/routes">
                <ArrowLeft className="h-4 w-4" />
                {t("schoolRouteEditor.backRoutes")}
              </Link>
            </Button>
            <div>
              <h1 className="text-xl font-extrabold text-foreground">
                {routeRes?.data.code ?? t("schoolRouteEditor.backRoutes")} ·{" "}
                {routeName || t("schoolRouteEditor.defaultEditor")}
              </h1>
              <p className="text-xs text-muted-foreground">{t("schoolRouteEditor.subtitle")}</p>
            </div>
          </div>

          <Can permission="routes:manage">
            <Button onClick={handleSaveRoute} disabled={updateRoute.isPending}>
              <Save className="h-4 w-4" />
              {t("schoolRouteEditor.saveRoute")}
            </Button>
          </Can>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={!routeRes?.data}
          onRetry={() => void refetch()}
        >
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Map + Route Title */}
            <div className="min-w-0 space-y-4 lg:col-span-7">
              <LiveMap buses={mapPreviewBuses} heightClass="h-[400px]" />

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {t("schoolRouteEditor.studentsCardTitle", { count: routeStudents.length })}
                  </CardTitle>
                  <CardDescription>{t("schoolRouteEditor.studentsCardDesc")}</CardDescription>
                </CardHeader>
                <CardContent className="max-h-[280px] space-y-2 overflow-y-auto">
                  {routeStudents.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {t("schoolRouteEditor.noStudents")}
                    </p>
                  ) : (
                    routeStudents.map((stu) => (
                      <div
                        key={stu.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-xs"
                      >
                        <div>
                          <Link
                            href={`/school/students/${stu.id}`}
                            className="font-bold text-foreground hover:text-primary hover:underline"
                          >
                            {stu.fullName}
                          </Link>
                          <p className="text-muted-foreground">{stu.grade}</p>
                        </div>
                        <select
                          aria-label={stu.fullName}
                          disabled={!canEdit}
                          value={stu.stopId}
                          onChange={(e) => void handleAssignStudentStop(stu.id, e.target.value)}
                          className="h-9 rounded-lg border border-input bg-surface px-2.5 text-xs font-medium text-foreground disabled:opacity-60"
                        >
                          {stops.map((st) => (
                            <option key={st.id} value={st.id}>
                              #{st.order} {st.name} ({st.scheduledTime})
                            </option>
                          ))}
                        </select>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Stop Order Editor */}
            <Card className="min-w-0 lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">
                  {t("schoolRouteEditor.orderedStopsTitle", { count: stops.length })}
                </CardTitle>
                <CardDescription>{t("schoolRouteEditor.orderedStopsDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-route-name">{t("schoolRouteEditor.routeName")}</Label>
                  <Input
                    id="edit-route-name"
                    value={routeName}
                    disabled={!canEdit}
                    onChange={(e) => setRouteName(e.target.value)}
                  />
                </div>

                <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
                  {stops.map((stop, idx) => (
                    <div
                      key={stop.id}
                      draggable={canEdit}
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIdx !== null) moveStop(dragIdx, idx);
                        setDragIdx(null);
                      }}
                      className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-2.5 text-xs shadow-sm sm:flex-nowrap"
                    >
                      <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground" />
                      <Badge variant="soft">{idx + 1}</Badge>
                      <Input
                        value={stop.name}
                        disabled={!canEdit}
                        onChange={(e) =>
                          setStops((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, name: e.target.value } : s)),
                          )
                        }
                        className="h-8 min-w-[140px] flex-1 text-xs"
                      />
                      <Input
                        type="time"
                        value={stop.scheduledTime}
                        disabled={!canEdit}
                        onChange={(e) =>
                          setStops((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, scheduledTime: e.target.value } : s,
                            ),
                          )
                        }
                        className="h-8 w-24 font-mono text-xs"
                      />
                      {canEdit && (
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => moveStop(idx, idx - 1)}
                            disabled={idx === 0}
                            aria-label={t("schoolRouteEditor.moveUpAria")}
                            className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveStop(idx, idx + 1)}
                            disabled={idx === stops.length - 1}
                            aria-label={t("schoolRouteEditor.moveDownAria")}
                            className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRemoveStopTarget({ stop, index: idx })}
                            aria-label={t("schoolRouteEditor.removeStopAria")}
                            className="rounded p-1 text-status-silent hover:bg-status-silent-bg"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <Can permission="routes:manage">
                  <div className="flex flex-wrap gap-2 border-t border-border pt-3 sm:flex-nowrap">
                    <Input
                      value={newStopName}
                      onChange={(e) => setNewStopName(e.target.value)}
                      placeholder={t("schoolRouteEditor.newStopPlaceholder")}
                      className="h-9 min-w-[140px] flex-1 text-xs"
                    />
                    <Input
                      type="time"
                      value={newStopTime}
                      onChange={(e) => setNewStopTime(e.target.value)}
                      className="h-9 w-24 font-mono text-xs"
                    />
                    <Button type="button" size="sm" variant="outline" onClick={addStop}>
                      <Plus className="h-3.5 w-3.5" />
                      {t("common.add")}
                    </Button>
                  </div>
                </Can>
              </CardContent>
            </Card>
          </div>
        </ScreenStateBoundary>
      </div>

      <ConfirmDialog
        open={Boolean(removeStopTarget)}
        onOpenChange={(v) => !v && setRemoveStopTarget(null)}
        title={t("schoolRouteEditor.removeStopTitle", {
          name: removeStopTarget?.stop.name ?? "",
        })}
        description={t("schoolRouteEditor.removeStopDesc")}
        confirmLabel={t("common.delete")}
        onConfirm={() => {
          if (!removeStopTarget) return;
          const { stop: removedStop, index: removedIdx } = removeStopTarget;
          setStops((prev) =>
            prev
              .filter((_, i) => i !== removedIdx)
              .map((s, i) => ({ ...s, order: i + 1 })),
          );
          showUndoToast({
            message: t("common.deleted", { item: removedStop.name }),
            undoLabel: t("common.undo"),
            onUndo: () => {
              setStops((prev) => {
                const copy = [...prev];
                copy.splice(Math.min(removedIdx, copy.length), 0, removedStop);
                return copy.map((s, i) => ({ ...s, order: i + 1 }));
              });
              toast.success(t("common.restored", { item: removedStop.name }));
            },
          });
        }}
      />
    </RouteGuard>
  );
}
