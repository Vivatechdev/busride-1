"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, MessageSquarePlus, ShieldAlert } from "lucide-react";
import { useIncidents, useUpdateIncident, type Incident } from "@busride/api-client";
import { formatDateTime, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Can,
  Card,
  CardContent,
  Dialog,
  DialogDescription,
  DialogTitle,
  DrawerContent,
  Input,
  Label,
  RouteGuard,
  ScreenStateBoundary,
  toast,
} from "@busride/ui";

export default function SchoolAlertsPage() {
  const { t, i18n } = useTranslation();
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState<Incident | null>(null);
  const [noteInput, setNoteInput] = useState("");
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  const { data: res, isLoading, isError, refetch } = useIncidents({
    status: statusFilter,
    pageSize: 50,
  });
  const updateIncident = useUpdateIncident();

  // Pin SOS items at top, then newest first
  const incidents = useMemo(() => {
    const list = res?.data ?? [];
    return [...list].sort((a, b) => {
      if (a.type === "sos" && b.type !== "sos") return -1;
      if (a.type !== "sos" && b.type === "sos") return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [res]);

  const handleAction = async (inc: Incident, nextStatus: Incident["status"], notes?: string) => {
    const key = notes !== undefined ? `note:${inc.id}` : `${inc.id}:${nextStatus}`;
    setPendingKey(key);
    try {
      await updateIncident.mutateAsync({
        id: inc.id,
        status: nextStatus,
        notes: notes ?? inc.notes,
      });
      toast.success(
        t("schoolAlerts.toastMarked", { status: t(`status.${nextStatus}`) }),
      );
      setSelected(null);
      setNoteInput("");
    } finally {
      setPendingKey(null);
    }
  };

  return (
    <RouteGuard permission="alerts:view">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {t("schoolAlerts.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("schoolAlerts.subtitle")}</p>
          </div>
          <select
            aria-label={t("schoolAlerts.filterAria")}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-input bg-surface px-3 text-sm font-medium text-foreground"
          >
            <option value="">{t("common.allStatuses")}</option>
            <option value="open">{t("status.open")}</option>
            <option value="acknowledged">{t("status.acknowledged")}</option>
            <option value="resolved">{t("status.resolved")}</option>
          </select>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={incidents.length === 0}
          onRetry={() => void refetch()}
        >
          <div className="space-y-3">
            {incidents.map((inc) => {
              const isSos = inc.type === "sos";
              return (
                <Card
                  key={inc.id}
                  className={isSos ? "border-status-silent/50 bg-status-silent-bg/30" : undefined}
                >
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isSos
                            ? "bg-status-silent text-white"
                            : "bg-primary-soft text-primary"
                        }`}
                      >
                        {isSos ? (
                          <ShieldAlert className="h-5 w-5" />
                        ) : (
                          <AlertTriangle className="h-5 w-5" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-foreground">{inc.title}</h3>
                          <Badge variant={inc.severity === "critical" ? "danger" : "soft"}>
                            {inc.severity}
                          </Badge>
                          <Badge variant="outline">{t(`status.${inc.status}`)}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{inc.description}</p>
                        {inc.notes && (
                          <p className="rounded-lg bg-surface-subtle px-2.5 py-1.5 text-xs text-foreground">
                            <strong>{t("schoolAlerts.notePrefix")}</strong> {inc.notes}
                          </p>
                        )}
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {formatDateTime(inc.createdAt, { locale: i18n.language })} ·{" "}
                          {t("schoolAlerts.assignee", {
                            name: inc.assigneeName ?? t("common.unassigned"),
                          })}
                        </p>
                      </div>
                    </div>

                    <Can permission="alerts:manage">
                      <div className="flex flex-wrap items-center gap-2">
                        {inc.status === "open" && (
                          <Button
                            size="sm"
                            variant="outline"
                            loading={pendingKey === `${inc.id}:acknowledged`}
                            disabled={updateIncident.isPending}
                            onClick={() => void handleAction(inc, "acknowledged")}
                          >
                            {t("schoolAlerts.acknowledge")}
                          </Button>
                        )}
                        {inc.status !== "resolved" && (
                          <Button
                            size="sm"
                            loading={pendingKey === `${inc.id}:resolved`}
                            disabled={updateIncident.isPending}
                            onClick={() => void handleAction(inc, "resolved")}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {t("schoolAlerts.resolve")}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelected(inc);
                            setNoteInput(inc.notes ?? "");
                          }}
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          {t("schoolAlerts.noteBtn")}
                        </Button>
                      </div>
                    </Can>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScreenStateBoundary>
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(v) => !v && setSelected(null)}>
        <DrawerContent>
          <DialogTitle>{t("schoolAlerts.drawerTitle")}</DialogTitle>
          <DialogDescription>{selected?.title}</DialogDescription>
          {selected && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await handleAction(selected, selected.status, noteInput);
              }}
              className="mt-6 space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="inc-note">{t("schoolAlerts.internalNote")}</Label>
                <Input
                  id="inc-note"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder={t("schoolAlerts.notePlaceholder")}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setSelected(null)}>
                  {t("common.cancel")}
                </Button>
                <Button type="submit" loading={updateIncident.isPending}>
                  {t("schoolAlerts.saveNote")}
                </Button>
              </div>
            </form>
          )}
        </DrawerContent>
      </Dialog>
    </RouteGuard>
  );
}
