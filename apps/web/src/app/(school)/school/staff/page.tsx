"use client";

import React, { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus, Trash2 } from "lucide-react";
import {
  useAttendants,
  useCreateAttendant,
  useCreateDriver,
  useDeleteRecord,
  useDrivers,
  useRestoreRecord,
  type Attendant,
  type Driver,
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
  Input,
  Label,
  MaskedField,
  RouteGuard,
  ScreenStateBoundary,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  showUndoToast,
  toast,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";

type DriverRow = Driver & Record<string, unknown>;
type AttendantRow = Attendant & Record<string, unknown>;

export default function SchoolStaffPage() {
  const { t } = useTranslation();
  const schoolId = useActiveSchoolId();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [staffKind, setStaffKind] = useState<"driver" | "attendant">("driver");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+234803");
  const [licenseNumber, setLicenseNumber] = useState("LAG-44021");
  const [deleteTarget, setDeleteTarget] = useState<{
    resource: "drivers" | "attendants";
    item: Record<string, unknown>;
    id: string;
    name: string;
  } | null>(null);

  const { data: driversRes, isLoading, isError, refetch } = useDrivers({ q: search, pageSize: 100 });
  const { data: attendantsRes } = useAttendants({ q: search, pageSize: 100 });
  const createDriver = useCreateDriver();
  const createAttendant = useCreateAttendant();
  const deleteDriver = useDeleteRecord("drivers");
  const restoreDriver = useRestoreRecord("drivers");
  const deleteAttendant = useDeleteRecord("attendants");
  const restoreAttendant = useRestoreRecord("attendants");

  const drivers = (driversRes?.data ?? []) as DriverRow[];
  const attendants = (attendantsRes?.data ?? []) as AttendantRow[];

  const driverColumns = useMemo<ColumnDef<DriverRow, unknown>[]>(
    () => [
      { accessorKey: "name", header: t("schoolStaff.colDriverName") },
      {
        accessorKey: "phone",
        header: t("common.phoneMasked"),
        cell: ({ row }) => (
          <MaskedField
            value={row.original.phone}
            kind="phone"
            targetType="driver"
            targetId={row.original.id}
            fieldName="phone"
          />
        ),
      },
      {
        accessorKey: "licenseNumber",
        header: t("schoolStaff.colLicense"),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.licenseNumber}</span>,
      },
      {
        accessorKey: "complianceScore",
        header: t("schoolStaff.colCompliance"),
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <div className="h-2 w-20 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-status-ontime"
                style={{ width: `${row.original.complianceScore}%` }}
              />
            </div>
            <span className="font-mono text-xs font-bold">{row.original.complianceScore}%</span>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: t("common.status"),
        cell: ({ row }) => (
          <Badge variant={row.original.status === "active" ? "soft" : "outline"}>
            {t(`status.${row.original.status}`)}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <Can permission="staff:manage">
            <Button
              size="sm"
              variant="ghost"
              aria-label={t("common.delete")}
              className="text-status-silent hover:bg-status-silent-bg"
              onClick={() =>
                setDeleteTarget({
                  resource: "drivers",
                  item: { ...row.original },
                  id: row.original.id,
                  name: row.original.name,
                })
              }
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </Can>
        ),
      },
    ],
    [t],
  );

  const attendantColumns = useMemo<ColumnDef<AttendantRow, unknown>[]>(
    () => [
      { accessorKey: "name", header: t("schoolStaff.colAttendantName") },
      {
        accessorKey: "phone",
        header: t("common.phoneMasked"),
        cell: ({ row }) => (
          <MaskedField
            value={row.original.phone}
            kind="phone"
            targetType="attendant"
            targetId={row.original.id}
            fieldName="phone"
          />
        ),
      },
      {
        accessorKey: "status",
        header: t("common.status"),
        cell: ({ row }) => (
          <Badge variant={row.original.status === "active" ? "soft" : "outline"}>
            {t(`status.${row.original.status}`)}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <Can permission="staff:manage">
            <Button
              size="sm"
              variant="ghost"
              aria-label={t("common.delete")}
              className="text-status-silent hover:bg-status-silent-bg"
              onClick={() =>
                setDeleteTarget({
                  resource: "attendants",
                  item: { ...row.original },
                  id: row.original.id,
                  name: row.original.name,
                })
              }
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </Can>
        ),
      },
    ],
    [t],
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    if (staffKind === "driver") {
      await createDriver.mutateAsync({
        schoolId,
        name: name.trim(),
        phone: phone.trim(),
        licenseNumber: licenseNumber.trim(),
        status: "active",
      });
      toast.success(t("schoolStaff.toastAddedDriver", { name }));
    } else {
      await createAttendant.mutateAsync({
        schoolId,
        name: name.trim(),
        phone: phone.trim(),
        status: "active",
      });
      toast.success(t("schoolStaff.toastAddedAttendant", { name }));
    }
    setName("");
    setModalOpen(false);
  };

  return (
    <RouteGuard permission="staff:view">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {t("schoolStaff.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("schoolStaff.subtitle")}</p>
          </div>
          <Can permission="staff:manage">
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              {t("schoolStaff.addCrew")}
            </Button>
          </Can>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
        >
          <Tabs defaultValue="drivers">
            <TabsList>
              <TabsTrigger value="drivers">
                {t("schoolStaff.tabDrivers", { count: drivers.length })}
              </TabsTrigger>
              <TabsTrigger value="attendants">
                {t("schoolStaff.tabAttendants", { count: attendants.length })}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="drivers">
              <DataGrid
                data={drivers}
                columns={driverColumns}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder={t("schoolStaff.searchDrivers")}
                csvFilename="busride-drivers.csv"
              />
            </TabsContent>
            <TabsContent value="attendants">
              <DataGrid
                data={attendants}
                columns={attendantColumns}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder={t("schoolStaff.searchAttendants")}
                csvFilename="busride-attendants.csv"
              />
            </TabsContent>
          </Tabs>
        </ScreenStateBoundary>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogTitle>{t("schoolStaff.modalTitle")}</DialogTitle>
          <DialogDescription>{t("schoolStaff.modalDesc")}</DialogDescription>

          <form onSubmit={handleAdd} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={staffKind === "driver" ? "default" : "outline"}
                onClick={() => setStaffKind("driver")}
              >
                {t("schoolStaff.kindDriver")}
              </Button>
              <Button
                type="button"
                variant={staffKind === "attendant" ? "default" : "outline"}
                onClick={() => setStaffKind("attendant")}
              >
                {t("schoolStaff.kindAttendant")}
              </Button>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="staff-name">{t("common.name")}</Label>
              <Input
                id="staff-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("schoolStaff.namePlaceholder")}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="staff-phone">{t("common.phone")}</Label>
              <Input
                id="staff-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            {staffKind === "driver" && (
              <div className="space-y-1.5">
                <Label htmlFor="staff-lic">{t("schoolStaff.licenseField")}</Label>
                <Input
                  id="staff-lic"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={createDriver.isPending || createAttendant.isPending}>
                {t("schoolStaff.saveMember")}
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
          const target = deleteTarget;
          if (target.resource === "drivers") {
            await deleteDriver.mutateAsync(target.id);
          } else {
            await deleteAttendant.mutateAsync(target.id);
          }
          showUndoToast({
            message: t("common.deleted", { item: target.name }),
            undoLabel: t("common.undo"),
            onUndo: async () => {
              if (target.resource === "drivers") {
                await restoreDriver.mutateAsync(target.item);
              } else {
                await restoreAttendant.mutateAsync(target.item);
              }
              toast.success(t("common.restored", { item: target.name }));
            },
          });
        }}
      />
    </RouteGuard>
  );
}
