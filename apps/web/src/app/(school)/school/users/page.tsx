"use client";

import React, { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { UserPlus } from "lucide-react";
import {
  useInviteSchoolUser,
  useUpdateUser,
  useUsers,
  type UserAccount,
} from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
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
  showUndoToast,
  toast,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";

type UserRow = UserAccount & Record<string, unknown>;

export default function SchoolUsersPage() {
  const { t } = useTranslation();
  const schoolId = useActiveSchoolId();
  const [search, setSearch] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [disableTarget, setDisableTarget] = useState<UserAccount | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+234803");
  const [role, setRole] = useState<"school_owner" | "transport_head" | "school_viewer">(
    "transport_head",
  );

  const { data: usersRes, isLoading, isError, refetch } = useUsers({
    schoolId,
    q: search,
    pageSize: 100,
  });
  const inviteUser = useInviteSchoolUser();
  const updateUser = useUpdateUser();

  const rows = useMemo<UserRow[]>(
    () =>
      ((usersRes?.data ?? []) as UserRow[]).filter(
        (u) =>
          u.role === "school_owner" ||
          u.role === "transport_head" ||
          u.role === "school_viewer",
      ),
    [usersRes],
  );

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    await inviteUser.mutateAsync({
      schoolId,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
    });
    toast.success(
      t("schoolUsers.toastInvited", { name, role: t(`common.roles.${role}`) }),
    );
    setName("");
    setEmail("");
    setInviteOpen(false);
  };

  const columns = useMemo<ColumnDef<UserRow, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: t("schoolUsers.colStaffMember"),
        cell: ({ row }) => (
          <div>
            <p className="font-bold text-foreground">{row.original.name}</p>
            <p className="text-xs text-muted-foreground">{row.original.email}</p>
          </div>
        ),
      },
      {
        accessorKey: "phone",
        header: t("common.phoneMasked"),
        cell: ({ row }) => (
          <MaskedField
            value={row.original.phone}
            kind="phone"
            targetType="user"
            targetId={row.original.id}
            fieldName="phone"
          />
        ),
      },
      {
        accessorKey: "role",
        header: t("common.role"),
        cell: ({ row }) => (
          <select
            aria-label={row.original.name}
            value={row.original.role}
            onChange={async (e) => {
              await updateUser.mutateAsync({
                id: row.original.id,
                role: e.target.value as UserAccount["role"],
              });
              toast.success(t("schoolUsers.toastUpdatedRole", { name: row.original.name }));
            }}
            className="h-8 rounded-lg border border-input bg-surface px-2 text-xs text-foreground"
          >
            <option value="school_owner">{t("common.roles.school_owner")}</option>
            <option value="transport_head">{t("common.roles.transport_head")}</option>
            <option value="school_viewer">{t("common.roles.school_viewer")}</option>
          </select>
        ),
      },
      {
        accessorKey: "status",
        header: t("common.status"),
        cell: ({ row }) => (
          <Badge variant={row.original.status === "disabled" ? "danger" : "soft"}>
            {t(`status.${row.original.status}`)}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) =>
          row.original.status !== "disabled" && (
            <Button
              size="sm"
              variant="ghost"
              className="text-status-silent"
              onClick={() => setDisableTarget(row.original)}
            >
              {t("schoolUsers.disableBtn")}
            </Button>
          ),
      },
    ],
    [t, updateUser],
  );

  return (
    <RouteGuard permission="school_users:manage">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {t("schoolUsers.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("schoolUsers.subtitle")}</p>
          </div>
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" />
            {t("schoolUsers.inviteStaff")}
          </Button>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={rows.length === 0 && !search}
          onRetry={() => void refetch()}
        >
          <DataGrid
            data={rows}
            columns={columns}
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder={t("schoolUsers.searchPlaceholder")}
            csvFilename="busride-school-users.csv"
          />
        </ScreenStateBoundary>
      </div>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogTitle>{t("schoolUsers.inviteTitle")}</DialogTitle>
          <DialogDescription>{t("schoolUsers.inviteDesc")}</DialogDescription>
          <form onSubmit={handleInvite} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="inv-name">{t("common.name")}</Label>
              <Input
                id="inv-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-email">{t("common.email")}</Label>
              <Input
                id="inv-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="inv-phone">{t("common.phone")}</Label>
                <Input
                  id="inv-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-role">{t("common.role")}</Label>
                <select
                  id="inv-role"
                  value={role}
                  onChange={(e) =>
                    setRole(
                      e.target.value as "school_owner" | "transport_head" | "school_viewer",
                    )
                  }
                  className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-xs text-foreground"
                >
                  <option value="school_owner">{t("common.roles.school_owner")}</option>
                  <option value="transport_head">{t("common.roles.transport_head")}</option>
                  <option value="school_viewer">{t("common.roles.school_viewer")}</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={inviteUser.isPending}>
                {t("schoolUsers.sendInvite")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(disableTarget)}
        onOpenChange={(v) => !v && setDisableTarget(null)}
        title={t("schoolUsers.disableTitle", { name: disableTarget?.name ?? "" })}
        description={t("schoolUsers.disableDesc")}
        confirmLabel={t("schoolUsers.disableConfirm")}
        typePhrase="DISABLE"
        onConfirm={async () => {
          if (!disableTarget) return;
          const prevStatus = disableTarget.status;
          const targetId = disableTarget.id;
          const targetName = disableTarget.name;
          await updateUser.mutateAsync({ id: targetId, status: "disabled" });
          showUndoToast({
            message: t("schoolUsers.toastDisabled", { name: targetName }),
            undoLabel: t("common.undo"),
            onUndo: async () => {
              await updateUser.mutateAsync({ id: targetId, status: prevStatus });
              toast.success(t("common.restored", { item: targetName }));
            },
          });
        }}
      />
    </RouteGuard>
  );
}
