"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { AlertCircle, CheckCircle2, FileUp, Plus, Trash2, Upload } from "lucide-react";
import {
  useCreateStudent,
  useDeleteRecord,
  useImportStudents,
  useRestoreRecord,
  useRoutes,
  useStudents,
  type ImportStudentRowInput,
  type Student,
} from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Can,
  ConfirmDialog,
  DataGrid,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DrawerContent,
  Input,
  Label,
  MaskedField,
  RouteGuard,
  ScreenStateBoundary,
  Stepper,
  showUndoToast,
  toast,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";

type StudentRow = Student & Record<string, unknown>;

const SAMPLE_CSV = `first_name,last_name,class,parent_name,parent_phone
Chidi,Eze,Primary 4,Ngozi Eze,+2348035550101
Tolu,Adebayo,JSS 1,Bola Adebayo,+2348055550102
Aisha,Bello,Primary 2,Sadiq Bello,+2348095550103
Kemi,Ogunleye,SS 1,Femi Ogunleye,invalid`;

export default function SchoolStudentsPage() {
  const { t } = useTranslation();
  const schoolId = useActiveSchoolId();
  const [search, setSearch] = useState("");
  const [routeFilter, setRouteFilter] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");
  const [stopFilter, setStopFilter] = useState("");

  // Add single student modal
  const [addOpen, setAddOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [grade, setGrade] = useState("Primary 4");
  const [targetRouteId, setTargetRouteId] = useState("");
  const [targetStopId, setTargetStopId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  // CSV Import Wizard state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [colMap, setColMap] = useState({
    firstName: 0,
    lastName: 1,
    grade: 2,
    guardianName: 3,
    guardianPhone: 4,
  });
  const [importRouteId, setImportRouteId] = useState("");
  const [importStopId, setImportStopId] = useState("");

  const { data: studentsRes, isLoading, isError, refetch } = useStudents({
    q: search,
    routeId: routeFilter,
    page: 1,
    pageSize: 600,
  });
  const { data: routesRes } = useRoutes({ pageSize: 100 });
  const createStudent = useCreateStudent();
  const importStudents = useImportStudents();
  const deleteStudent = useDeleteRecord("students");
  const restoreStudent = useRestoreRecord("students");

  const routes = routesRes?.data ?? [];
  const selectedRouteForImport =
    routes.find((r) => r.id === (importRouteId || routes[0]?.id)) ?? routes[0];
  const selectedRouteForAdd =
    routes.find((r) => r.id === (targetRouteId || routes[0]?.id)) ?? routes[0];

  const rows = useMemo<StudentRow[]>(() => {
    const all = (studentsRes?.data ?? []) as StudentRow[];
    return all.filter((s) => {
      if (gradeFilter && s.grade !== gradeFilter) return false;
      if (stopFilter && s.stopId !== stopFilter) return false;
      return true;
    });
  }, [gradeFilter, stopFilter, studentsRes]);

  const parsedCsv = useMemo(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return { headers: [] as string[], rows: [] as string[][] };
    const headers = lines[0]!.split(",").map((c) => c.trim());
    const dataRows = lines.slice(1).map((line) => line.split(",").map((c) => c.trim()));
    return { headers, rows: dataRows };
  }, [csvText]);

  const validatedCsvRows = useMemo(() => {
    const fallbackRouteId = selectedRouteForImport?.id ?? "rte_01";
    const fallbackStopId = importStopId || selectedRouteForImport?.stops[0]?.id || "rte_01_stp_01";

    return parsedCsv.rows.map((cells, idx) => {
      const fName = cells[colMap.firstName] ?? "";
      const lName = cells[colMap.lastName] ?? "";
      const cls = cells[colMap.grade] ?? "";
      const gName = cells[colMap.guardianName] ?? "";
      const gPhone = cells[colMap.guardianPhone] ?? "";
      const errors: string[] = [];
      if (!fName || !lName) errors.push(t("schoolStudents.errMissingName"));
      if (!cls) errors.push(t("schoolStudents.errMissingClass"));
      if (!gPhone || gPhone.length < 10) errors.push(t("schoolStudents.errInvalidPhone"));

      const rowInput: ImportStudentRowInput = {
        firstName: fName,
        lastName: lName,
        grade: cls,
        routeId: fallbackRouteId,
        stopId: fallbackStopId,
        guardianName: gName || "Parent",
        guardianPhone: gPhone,
      };
      return { idx: idx + 1, rowInput, errors, valid: errors.length === 0 };
    });
  }, [colMap, importStopId, parsedCsv.rows, selectedRouteForImport, t]);

  const validImportRows = validatedCsvRows.filter((r) => r.valid).map((r) => r.rowInput);

  const handleConfirmImport = async () => {
    if (validImportRows.length === 0) {
      toast.error(t("schoolStudents.errNoValid"));
      return;
    }
    const res = await importStudents.mutateAsync({
      schoolId,
      rows: validImportRows,
    });
    toast.success(t("schoolStudents.toastImported", { count: res.data.importedCount }));
    setWizardOpen(false);
    setWizardStep(0);
  };

  const handleCreateSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;
    await createStudent.mutateAsync({
      schoolId,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      grade,
      routeId: selectedRouteForAdd?.id ?? "rte_01",
      stopId: targetStopId || selectedRouteForAdd?.stops[0]?.id || "rte_01_stp_01",
    });
    toast.success(
      t("schoolStudents.toastAdded", { name: `${firstName.trim()} ${lastName.trim()}` }),
    );
    setFirstName("");
    setLastName("");
    setAddOpen(false);
  };

  const columns = useMemo<ColumnDef<StudentRow, unknown>[]>(
    () => [
      {
        accessorKey: "fullName",
        header: t("schoolStudents.colStudent"),
        cell: ({ row }) => (
          <Link
            href={`/school/students/${row.original.id}`}
            className="font-bold text-foreground hover:text-primary hover:underline"
          >
            {row.original.fullName}
          </Link>
        ),
      },
      { accessorKey: "grade", header: t("schoolStudents.colClass") },
      {
        accessorKey: "routeId",
        header: t("schoolStudents.colRoute"),
        cell: ({ row }) => {
          const r = routes.find((rt) => rt.id === row.original.routeId);
          return r ? `${r.code} · ${r.name}` : row.original.routeId;
        },
      },
      {
        accessorKey: "pickupCode",
        header: t("schoolStudents.colGuardianPhone"),
        cell: ({ row }) => (
          <MaskedField
            value={`+234803${row.original.pickupCode}912`}
            kind="phone"
            targetType="student"
            targetId={row.original.id}
            fieldName="guardian_phone"
          />
        ),
      },
      {
        accessorKey: "attendanceToday",
        header: t("schoolStudents.colToday"),
        cell: ({ row }) => (
          <Badge variant={row.original.attendanceToday === "absent" ? "danger" : "soft"}>
            {t(`status.${row.original.attendanceToday}`)}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <Can permission="students:update">
            <Button
              size="sm"
              variant="ghost"
              aria-label={t("common.delete")}
              className="text-status-silent hover:bg-status-silent-bg"
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </Can>
        ),
      },
    ],
    [routes, t],
  );

  const uniqueGrades = [
    "Nursery 2",
    "Primary 1",
    "Primary 2",
    "Primary 3",
    "Primary 4",
    "Primary 5",
    "JSS 1",
    "JSS 3",
    "SS 1",
    "SS 2",
  ];
  const activeRouteObj = routes.find((r) => r.id === routeFilter);

  return (
    <RouteGuard permission="students:view">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {t("schoolStudents.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("schoolStudents.subtitle")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Can permission="students:import">
              <Button variant="outline" onClick={() => setWizardOpen(true)}>
                <FileUp className="h-4 w-4" />
                {t("schoolStudents.csvWizardBtn")}
              </Button>
            </Can>
            <Can permission="students:create">
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4" />
                {t("schoolStudents.addStudentBtn")}
              </Button>
            </Can>
          </div>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={rows.length === 0 && !search && !routeFilter && !gradeFilter}
          onRetry={() => void refetch()}
        >
          <DataGrid
            data={rows}
            columns={columns}
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder={t("schoolStudents.searchPlaceholder")}
            csvFilename="busride-students.csv"
            filtersSlot={
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={t("schoolStudents.colRoute")}
                  value={routeFilter}
                  onChange={(e) => {
                    setRouteFilter(e.target.value);
                    setStopFilter("");
                  }}
                  className="h-10 rounded-lg border border-input bg-surface px-3 text-xs font-medium text-foreground"
                >
                  <option value="">{t("schoolStudents.allRoutes")}</option>
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} · {r.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={t("schoolStudents.colClass")}
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-surface px-3 text-xs font-medium text-foreground"
                >
                  <option value="">{t("schoolStudents.allClasses")}</option>
                  {uniqueGrades.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                {activeRouteObj && (
                  <select
                    aria-label={t("schoolStudents.boardingStop")}
                    value={stopFilter}
                    onChange={(e) => setStopFilter(e.target.value)}
                    className="h-10 rounded-lg border border-input bg-surface px-3 text-xs font-medium text-foreground"
                  >
                    <option value="">{t("schoolStudents.allStops")}</option>
                    {activeRouteObj.stops.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            }
          />
        </ScreenStateBoundary>
      </div>

      {/* Add Student Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogTitle>{t("schoolStudents.addModalTitle")}</DialogTitle>
          <DialogDescription>{t("schoolStudents.addModalDesc")}</DialogDescription>

          <form onSubmit={handleCreateSingle} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="stu-fname">{t("schoolStudents.firstName")}</Label>
                <Input
                  id="stu-fname"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stu-lname">{t("schoolStudents.lastName")}</Label>
                <Input
                  id="stu-lname"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stu-grade">{t("schoolStudents.classGrade")}</Label>
              <select
                id="stu-grade"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
              >
                {uniqueGrades.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stu-route">{t("schoolStudents.route")}</Label>
              <select
                id="stu-route"
                value={selectedRouteForAdd?.id ?? ""}
                onChange={(e) => {
                  setTargetRouteId(e.target.value);
                  setTargetStopId("");
                }}
                className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
              >
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} · {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stu-stop">{t("schoolStudents.boardingStop")}</Label>
              <select
                id="stu-stop"
                value={targetStopId || selectedRouteForAdd?.stops[0]?.id || ""}
                onChange={(e) => setTargetStopId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
              >
                {(selectedRouteForAdd?.stops ?? []).map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.scheduledTime})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={createStudent.isPending}>
                {t("schoolStudents.saveStudent")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* CSV Import Wizard Drawer */}
      <Dialog open={wizardOpen} onOpenChange={setWizardOpen}>
        <DrawerContent className="max-w-xl">
          <DialogTitle>{t("schoolStudents.wizardTitle")}</DialogTitle>
          <DialogDescription>{t("schoolStudents.wizardDesc")}</DialogDescription>

          <div className="mt-5">
            <Stepper
              activeStep={wizardStep}
              steps={[
                { id: "upload", label: t("schoolStudents.stepUpload") },
                { id: "map", label: t("schoolStudents.stepMap") },
                { id: "validate", label: t("schoolStudents.stepValidate") },
                { id: "confirm", label: t("schoolStudents.stepConfirm") },
              ]}
            />
          </div>

          <div className="mt-6 flex-1 space-y-4 overflow-y-auto pr-1 text-sm">
            {wizardStep === 0 && (
              <div className="space-y-3">
                <Label htmlFor="csv-file">{t("schoolStudents.csvInputLabel")}</Label>
                <input
                  id="csv-file"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) setCsvText(await file.text());
                  }}
                  className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-primary-soft file:px-3 file:py-2 file:text-xs file:font-semibold file:text-accent-foreground"
                />
                <textarea
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  rows={8}
                  className="w-full rounded-xl border border-input bg-surface p-3 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <p className="text-xs text-muted-foreground">
                  {t("schoolStudents.detectedRows", { count: parsedCsv.rows.length })}
                </p>
              </div>
            )}

            {wizardStep === 1 && (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">{t("schoolStudents.mapHint")}</p>
                {(
                  [
                    ["firstName", t("schoolStudents.firstName")],
                    ["lastName", t("schoolStudents.lastName")],
                    ["grade", t("schoolStudents.classGrade")],
                    ["guardianName", t("schoolStudents.guardianName")],
                    ["guardianPhone", t("schoolStudents.guardianPhone")],
                  ] as const
                ).map(([field, fieldLabel]) => (
                  <div key={field} className="flex flex-wrap items-center justify-between gap-2">
                    <Label>{fieldLabel}</Label>
                    <select
                      value={colMap[field]}
                      onChange={(e) =>
                        setColMap((prev) => ({ ...prev, [field]: Number(e.target.value) }))
                      }
                      className="h-9 w-full rounded-lg border border-input bg-surface px-3 text-xs text-foreground sm:w-56"
                    >
                      {parsedCsv.headers.map((h, i) => (
                        <option key={`${h}-${i}`} value={i}>
                          {t("schoolStudents.colPrefix", { index: i + 1, header: h })}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}

                <div className="grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>{t("schoolStudents.defaultRoute")}</Label>
                    <select
                      value={selectedRouteForImport?.id ?? ""}
                      onChange={(e) => {
                        setImportRouteId(e.target.value);
                        setImportStopId("");
                      }}
                      className="h-9 w-full rounded-lg border border-input bg-surface px-2.5 text-xs text-foreground"
                    >
                      {routes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.code} · {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>{t("schoolStudents.defaultStop")}</Label>
                    <select
                      value={importStopId || selectedRouteForImport?.stops[0]?.id || ""}
                      onChange={(e) => setImportStopId(e.target.value)}
                      className="h-9 w-full rounded-lg border border-input bg-surface px-2.5 text-xs text-foreground"
                    >
                      {(selectedRouteForImport?.stops ?? []).map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-status-ontime">
                    {t("schoolStudents.validRowsCount", { count: validImportRows.length })}
                  </span>
                  <span className="font-semibold text-status-silent">
                    {t("schoolStudents.errorRowsCount", {
                      count: validatedCsvRows.length - validImportRows.length,
                    })}
                  </span>
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {validatedCsvRows.map((item) => (
                    <div
                      key={item.idx}
                      className={`rounded-xl border p-3 text-xs ${
                        item.valid
                          ? "border-border bg-surface"
                          : "border-status-silent/40 bg-status-silent-bg"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">
                          {t("schoolStudents.rowLabel", {
                            index: item.idx,
                            firstName: item.rowInput.firstName,
                            lastName: item.rowInput.lastName,
                            grade: item.rowInput.grade,
                          })}
                        </span>
                        {item.valid ? (
                          <CheckCircle2 className="h-4 w-4 text-status-ontime" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-status-silent" />
                        )}
                      </div>
                      {!item.valid && (
                        <p className="mt-1 font-medium text-status-silent">
                          {item.errors.join(" · ")}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div className="space-y-3 rounded-xl border border-primary/25 bg-primary-soft p-4 text-xs">
                <p className="font-bold text-foreground">
                  {t("schoolStudents.readyTitle", {
                    count: validImportRows.length,
                    route: selectedRouteForImport?.name ?? "",
                  })}
                </p>
                <p className="text-muted-foreground">{t("schoolStudents.readyDesc")}</p>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <Button
              variant="outline"
              disabled={wizardStep === 0}
              onClick={() => setWizardStep((s) => Math.max(0, s - 1))}
            >
              {t("common.back")}
            </Button>
            {wizardStep < 3 ? (
              <Button onClick={() => setWizardStep((s) => Math.min(3, s + 1))}>
                {t("common.continue")}
              </Button>
            ) : (
              <Button onClick={handleConfirmImport} disabled={importStudents.isPending}>
                <Upload className="h-4 w-4" />
                {t("schoolStudents.importBtn", { count: validImportRows.length })}
              </Button>
            )}
          </div>
        </DrawerContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={t("common.confirmDeleteTitle", { item: deleteTarget?.fullName ?? "" })}
        description={t("common.confirmDeleteDesc")}
        confirmLabel={t("common.delete")}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const snapshot = { ...deleteTarget } as unknown as Record<string, unknown>;
          const studentName = deleteTarget.fullName;
          await deleteStudent.mutateAsync(deleteTarget.id);
          showUndoToast({
            message: t("common.deleted", { item: studentName }),
            undoLabel: t("common.undo"),
            onUndo: async () => {
              await restoreStudent.mutateAsync(snapshot);
              toast.success(t("common.restored", { item: studentName }));
            },
          });
        }}
      />
    </RouteGuard>
  );
}
