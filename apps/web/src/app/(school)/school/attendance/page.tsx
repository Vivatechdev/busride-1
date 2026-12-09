"use client";

import React, { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, Clock } from "lucide-react";
import {
  useAbsences,
  useRoutes,
  useStudents,
  useUpdateAbsence,
  useUpdateStudent,
  type AbsenceRecord,
  type Student,
} from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Can,
  DataGrid,
  RouteGuard,
  ScreenStateBoundary,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast,
  useCan,
} from "@busride/ui";

type StudentRow = Student & Record<string, unknown>;
type AbsenceRow = AbsenceRecord & Record<string, unknown>;

export default function SchoolAttendancePage() {
  const { t } = useTranslation();
  const canManage = useCan("attendance:manage");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { data: studentsRes, isLoading, isError, refetch } = useStudents({
    q: search,
    status: statusFilter,
    pageSize: 600,
  });
  const { data: absencesRes } = useAbsences({ q: search, pageSize: 100 });
  const { data: routesRes } = useRoutes({ pageSize: 100 });
  const updateStudent = useUpdateStudent();
  const updateAbsence = useUpdateAbsence();

  const routes = routesRes?.data ?? [];
  const boardingRows = (studentsRes?.data ?? []) as StudentRow[];
  const absenceRows = (absencesRes?.data ?? []) as AbsenceRow[];

  const boardingColumns = useMemo<ColumnDef<StudentRow, unknown>[]>(
    () => [
      { accessorKey: "fullName", header: t("schoolAttendance.colStudent") },
      { accessorKey: "grade", header: t("schoolAttendance.colClass") },
      {
        accessorKey: "routeId",
        header: t("schoolAttendance.colRoute"),
        cell: ({ row }) => {
          const r = routes.find((rt) => rt.id === row.original.routeId);
          return r ? `${r.code} · ${r.name}` : row.original.routeId;
        },
      },
      {
        accessorKey: "attendanceToday",
        header: t("schoolAttendance.colTodayStatus"),
        cell: ({ row }) => {
          const val = row.original.attendanceToday;
          return (
            <Badge variant={val === "absent" ? "danger" : val === "boarded" || val === "dropped" ? "soft" : "outline"}>
              {t(`status.${val}`)}
            </Badge>
          );
        },
      },
      {
        id: "update",
        header: t("schoolAttendance.colUpdate"),
        cell: ({ row }) =>
          canManage ? (
            <select
              aria-label={row.original.fullName}
              value={row.original.attendanceToday}
              onChange={async (e) => {
                await updateStudent.mutateAsync({
                  id: row.original.id,
                  attendanceToday: e.target.value as Student["attendanceToday"],
                });
                toast.success(
                  t("schoolAttendance.toastUpdated", { name: row.original.fullName }),
                );
              }}
              className="h-8 rounded-lg border border-input bg-surface px-2 text-xs text-foreground"
            >
              <option value="pending">{t("status.pending")}</option>
              <option value="boarded">{t("status.boarded")}</option>
              <option value="dropped">{t("status.dropped")}</option>
              <option value="absent">{t("status.absent")}</option>
            </select>
          ) : (
            <span className="text-xs text-muted-foreground">{t("common.readOnly")}</span>
          ),
      },
    ],
    [canManage, routes, t, updateStudent],
  );

  const absenceColumns = useMemo<ColumnDef<AbsenceRow, unknown>[]>(
    () => [
      { accessorKey: "date", header: t("schoolAttendance.colDate") },
      { accessorKey: "studentName", header: t("schoolAttendance.colStudent") },
      { accessorKey: "grade", header: t("schoolAttendance.colClass") },
      { accessorKey: "routeName", header: t("schoolAttendance.colRoute") },
      { accessorKey: "reason", header: t("schoolAttendance.colReason") },
      { accessorKey: "reportedBy", header: t("schoolAttendance.colReportedBy") },
      {
        accessorKey: "status",
        header: t("common.status"),
        cell: ({ row }) => (
          <Badge variant={row.original.status === "acknowledged" ? "soft" : "danger"}>
            {t(`status.${row.original.status}`)}
          </Badge>
        ),
      },
      {
        id: "ack",
        header: "",
        cell: ({ row }) =>
          row.original.status === "reported" ? (
            <Can permission="attendance:manage">
              <Button
                size="sm"
                variant="outline"
                loading={updateAbsence.isPending}
                onClick={async () => {
                  await updateAbsence.mutateAsync({
                    id: row.original.id,
                    status: "acknowledged",
                  });
                  toast.success(
                    t("schoolAttendance.toastAcknowledged", {
                      name: row.original.studentName,
                    }),
                  );
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t("schoolAttendance.acknowledge")}
              </Button>
            </Can>
          ) : null,
      },
    ],
    [t, updateAbsence],
  );

  return (
    <RouteGuard permission="attendance:view">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {t("schoolAttendance.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("schoolAttendance.subtitle")}</p>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
        >
          <Tabs defaultValue="boarding">
            <TabsList>
              <TabsTrigger value="boarding">
                {t("schoolAttendance.tabBoarding", { count: boardingRows.length })}
              </TabsTrigger>
              <TabsTrigger value="absences">
                {t("schoolAttendance.tabAbsences", { count: absenceRows.length })}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="boarding">
              <DataGrid
                data={boardingRows}
                columns={boardingColumns}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder={t("schoolAttendance.searchBoarding")}
                csvFilename="busride-daily-boarding.csv"
                filtersSlot={
                  <select
                    aria-label={t("schoolAttendance.colTodayStatus")}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-10 rounded-lg border border-input bg-surface px-3 text-xs font-medium text-foreground"
                  >
                    <option value="">{t("schoolAttendance.allStates")}</option>
                    <option value="boarded">{t("status.boarded")}</option>
                    <option value="dropped">{t("status.dropped")}</option>
                    <option value="pending">{t("status.pending")}</option>
                    <option value="absent">{t("status.absent")}</option>
                  </select>
                }
              />
            </TabsContent>

            <TabsContent value="absences">
              <DataGrid
                data={absenceRows}
                columns={absenceColumns}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder={t("schoolAttendance.searchAbsences")}
                csvFilename="busride-absences.csv"
              />
            </TabsContent>
          </Tabs>
        </ScreenStateBoundary>
      </div>
    </RouteGuard>
  );
}
