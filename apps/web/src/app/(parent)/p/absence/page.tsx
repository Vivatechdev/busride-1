"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarX2, CheckCircle2 } from "lucide-react";
import { useAbsences, useCreateAbsence, useParentChildren } from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  LoadingState,
  RouteGuard,
  ScreenStateBoundary,
  toast,
  useAuth,
} from "@busride/ui/parent-ui";
import { ParentAppShell } from "@/components/parent-shell";

function buildDateRange(start: string, end: string): string[] {
  const s = new Date(start);
  const e = new Date(end || start);
  if (Number.isNaN(s.getTime())) return [start];
  if (Number.isNaN(e.getTime()) || e < s) return [start];
  const dates: string[] = [];
  const cur = new Date(s);
  for (let i = 0; i < 14 && cur <= e; i++) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return dates.length > 0 ? dates : [start];
}

function ParentAbsenceContent() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const initialChild = searchParams.get("childId") ?? "";

  const { data: childrenRes, isLoading, isError, refetch } = useParentChildren("grd_001");
  const { data: absencesRes } = useAbsences({ pageSize: 50 });
  const createAbsence = useCreateAbsence();

  const children = childrenRes?.data ?? [];
  const today = new Date().toISOString().slice(0, 10);

  const [childId, setChildId] = useState(initialChild);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [reasonCode, setReasonCode] = useState("family");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!childId && children[0]) {
      setChildId(children[0].student.id);
    }
  }, [childId, children]);

  const reasonLabels: Record<string, string> = {
    family: t("parentAbsence.reasonFamily"),
    clinic: t("parentAbsence.reasonClinic"),
    dropoff: t("parentAbsence.reasonDropoff"),
    other: t("parentAbsence.reasonOther"),
  };

  const selectedChild = children.find((c) => c.student.id === childId) ?? children[0];
  const childIdsSet = new Set(children.map((c) => c.student.id));
  const recentAbsences = (absencesRes?.data ?? []).filter((a) => childIdsSet.has(a.studentId));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild) return;
    const dates = buildDateRange(startDate, endDate);
    const reasonText = notes.trim()
      ? `${reasonLabels[reasonCode]} — ${notes.trim()}`
      : reasonLabels[reasonCode]!;

    await createAbsence.mutateAsync({
      studentId: selectedChild.student.id,
      dates,
      reason: reasonText,
      reportedBy: user?.name ?? "Tunde Okafor",
    });

    toast.success(
      t("parentAbsence.toastSubmitted", { name: selectedChild.student.firstName }),
    );
    setNotes("");
  };

  return (
    <ParentAppShell>
      <RouteGuard permission="parent:absence:create">
        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={children.length === 0}
          onRetry={() => void refetch()}
        >
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("parentAbsence.title")}
              </h1>
              <p className="text-sm text-muted-foreground">{t("parentAbsence.subtitle")}</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="min-w-0 lg:col-span-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarX2 className="h-4 w-4 text-primary" />
                    {t("parentAbsence.title")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="abs-child">{t("parentAbsence.childLabel")}</Label>
                      <select
                        id="abs-child"
                        value={selectedChild?.student.id ?? ""}
                        onChange={(e) => setChildId(e.target.value)}
                        className="min-h-[44px] w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                      >
                        {children.map((c) => (
                          <option key={c.student.id} value={c.student.id}>
                            {c.student.fullName} ({c.student.grade})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="abs-start">{t("parentAbsence.startDate")}</Label>
                        <Input
                          id="abs-start"
                          type="date"
                          value={startDate}
                          onChange={(e) => {
                            setStartDate(e.target.value);
                            if (endDate < e.target.value) setEndDate(e.target.value);
                          }}
                          className="min-h-[44px]"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="abs-end">{t("parentAbsence.endDate")}</Label>
                        <Input
                          id="abs-end"
                          type="date"
                          min={startDate}
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="min-h-[44px]"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="abs-reason">{t("parentAbsence.reasonLabel")}</Label>
                      <select
                        id="abs-reason"
                        value={reasonCode}
                        onChange={(e) => setReasonCode(e.target.value)}
                        className="min-h-[44px] w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                      >
                        <option value="family">{t("parentAbsence.reasonFamily")}</option>
                        <option value="clinic">{t("parentAbsence.reasonClinic")}</option>
                        <option value="dropoff">{t("parentAbsence.reasonDropoff")}</option>
                        <option value="other">{t("parentAbsence.reasonOther")}</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="abs-notes">{t("parentAbsence.notesLabel")}</Label>
                      <textarea
                        id="abs-notes"
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={t("parentAbsence.notesPlaceholder")}
                        className="w-full rounded-xl border border-input bg-surface p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>

                    <Button
                      type="submit"
                      className="min-h-[44px] w-full"
                      disabled={createAbsence.isPending}
                    >
                      {t("parentAbsence.submitBtn")}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="min-w-0 lg:col-span-6">
                <CardHeader>
                  <CardTitle className="text-base">{t("parentAbsence.recentTitle")}</CardTitle>
                  <CardDescription>{selectedChild?.school.name}</CardDescription>
                </CardHeader>
                <CardContent className="max-h-[420px] space-y-2.5 overflow-y-auto text-xs">
                  {recentAbsences.length === 0 ? (
                    <p className="py-6 text-center text-muted-foreground">
                      {t("parentAbsence.noRecent")}
                    </p>
                  ) : (
                    recentAbsences.map((ab) => (
                      <div
                        key={ab.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-foreground">
                            {ab.studentName} · {ab.date}
                          </p>
                          <p className="truncate text-muted-foreground">{ab.reason}</p>
                        </div>
                        <Badge variant={ab.status === "acknowledged" ? "soft" : "outline"}>
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          {t(`status.${ab.status}`)}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </ScreenStateBoundary>
      </RouteGuard>
    </ParentAppShell>
  );
}

export default function ParentAbsencePage() {
  return (
    <Suspense fallback={<LoadingState rows={4} />}>
      <ParentAbsenceContent />
    </Suspense>
  );
}
