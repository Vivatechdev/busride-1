"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Copy, ExternalLink, Link2, Plus, QrCode, Trash2, UserCheck } from "lucide-react";
import {
  useCreatePickupPerson,
  useCreateShareLink,
  useDeleteRecord,
  useParentChildren,
  usePickupPersons,
  useRestoreRecord,
  useShareLinks,
  type PickupPerson,
  type ShareTrackingLink,
} from "@busride/api-client";
import { formatDateTime, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Label,
  RouteGuard,
  ScreenStateBoundary,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  showUndoToast,
  toast,
} from "@busride/ui/parent-ui";
import { ParentAppShell } from "@/components/parent-shell";

export default function ParentPickupPage() {
  const { t, i18n } = useTranslation();
  const { data: childrenRes, isLoading, isError, refetch } = useParentChildren("grd_001");
  const children = childrenRes?.data ?? [];
  const primaryChildId = children[0]?.student.id ?? "stu_001";

  const { data: personsRes } = usePickupPersons(primaryChildId);
  const { data: linksRes } = useShareLinks();

  const createPerson = useCreatePickupPerson();
  const createLink = useCreateShareLink();
  const deletePerson = useDeleteRecord("pickup-persons");
  const restorePerson = useRestoreRecord("pickup-persons");
  const deleteLink = useDeleteRecord("share-links");
  const restoreLink = useRestoreRecord("share-links");

  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);

  const [pStudentId, setPStudentId] = useState("");
  const [pName, setPName] = useState("");
  const [pRelation, setPRelation] = useState("");
  const [pPhone, setPPhone] = useState("+234803");

  const [lStudentId, setLStudentId] = useState("");
  const [lLabel, setLLabel] = useState("");
  const [lHours, setLHours] = useState(6);

  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: "person"; item: PickupPerson }
    | { kind: "link"; item: ShareTrackingLink }
    | null
  >(null);

  const persons = personsRes?.data ?? [];
  const links = linksRes?.data ?? [];

  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    await createPerson.mutateAsync({
      studentId: pStudentId || primaryChildId,
      name: pName.trim(),
      relationship: pRelation.trim() || "Relative",
      phone: pPhone.trim(),
    });
    toast.success(t("parentPickup.toastAddedPerson", { name: pName.trim() }));
    setPName("");
    setPRelation("");
    setPersonModalOpen(false);
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lLabel.trim()) return;
    await createLink.mutateAsync({
      studentId: lStudentId || primaryChildId,
      label: lLabel.trim(),
      hours: Number(lHours),
    });
    toast.success(t("parentPickup.toastLinkCreated"));
    setLLabel("");
    setLinkModalOpen(false);
  };

  const copyTrackingUrl = async (token: string) => {
    const url = `${window.location.origin}/p/t/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("parentPickup.toastCopied"));
    } catch {
      toast.info(url);
    }
  };

  return (
    <ParentAppShell>
      <RouteGuard permission="parent:pickup:manage">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("parentPickup.title")}
              </h1>
              <p className="text-sm text-muted-foreground">{t("parentPickup.subtitle")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-[44px]" asChild>
                <Link href={`/p/pass/${primaryChildId}`}>
                  <QrCode className="h-4 w-4 text-primary" />
                  {t("parentHome.dropoffPassBtn")}
                </Link>
              </Button>
            </div>
          </div>

          <ScreenStateBoundary
            isLoading={isLoading}
            isError={isError}
            onRetry={() => void refetch()}
          >
            <Tabs defaultValue="persons">
              <TabsList className="flex-wrap">
                <TabsTrigger value="persons" className="min-h-[44px]">
                  {t("parentPickup.tabPersons", { count: persons.length })}
                </TabsTrigger>
                <TabsTrigger value="links" className="min-h-[44px]">
                  {t("parentPickup.tabLinks", { count: links.length })}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="persons" className="space-y-4">
                <div className="flex justify-end">
                  <Button className="min-h-[44px]" onClick={() => setPersonModalOpen(true)}>
                    <Plus className="h-4 w-4" />
                    {t("parentPickup.addPersonBtn")}
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0">
                  {persons.map((p) => (
                    <Card key={p.id} className="min-w-0 overflow-hidden">
                      <CardContent className="flex items-center justify-between gap-3 p-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                            <UserCheck className="h-5 w-5" />
                          </span>
                          <div className="min-w-0 text-xs">
                            <p className="truncate text-sm font-bold text-foreground">{p.name}</p>
                            <p className="text-muted-foreground">
                              {p.relationship} · {p.phone}
                            </p>
                          </div>
                        </div>

                        <Button
                          size="icon"
                          variant="ghost"
                          className="min-h-[44px] min-w-[44px] shrink-0 text-status-silent hover:bg-status-silent-bg"
                          aria-label={t("common.delete")}
                          onClick={() => setDeleteTarget({ kind: "person", item: p })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="links" className="space-y-4">
                <div className="flex justify-end">
                  <Button className="min-h-[44px]" onClick={() => setLinkModalOpen(true)}>
                    <Link2 className="h-4 w-4" />
                    {t("parentPickup.createLinkBtn")}
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0">
                  {links.map((lk) => (
                    <Card key={lk.id} className="min-w-0 overflow-hidden">
                      <CardContent className="space-y-3 p-4 text-xs">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-foreground">{lk.label}</p>
                            <p className="text-muted-foreground">{lk.studentName}</p>
                          </div>
                          <Badge variant="soft">
                            {t("parentPickup.expiresAt", {
                              time: formatDateTime(lk.expiresAt, {
                                locale: i18n.language,
                                dateStyle: "short",
                                timeStyle: "short",
                              }),
                            })}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="min-h-[44px] flex-1"
                            onClick={() => void copyTrackingUrl(lk.token)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {t("parentPickup.copyBtn")}
                          </Button>
                          <Button size="sm" variant="soft" className="min-h-[44px]" asChild>
                            <Link href={`/p/t/${lk.token}`}>
                              <ExternalLink className="h-3.5 w-3.5" />
                              {t("parentPickup.openBtn")}
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="min-h-[44px] text-status-silent hover:bg-status-silent-bg"
                            onClick={() => setDeleteTarget({ kind: "link", item: lk })}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {t("parentPickup.revokeBtn")}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </ScreenStateBoundary>
        </div>

        {/* Add Pickup Person Dialog */}
        <Dialog open={personModalOpen} onOpenChange={setPersonModalOpen}>
          <DialogContent>
            <DialogTitle>{t("parentPickup.modalPersonTitle")}</DialogTitle>
            <DialogDescription>{t("parentPickup.modalPersonDesc")}</DialogDescription>

            <form onSubmit={handleAddPerson} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="pkp-child">{t("parentPickup.childLabel")}</Label>
                <select
                  id="pkp-child"
                  value={pStudentId || primaryChildId}
                  onChange={(e) => setPStudentId(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                >
                  {children.map((c) => (
                    <option key={c.student.id} value={c.student.id}>
                      {c.student.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pkp-name">{t("common.name")}</Label>
                <Input
                  id="pkp-name"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="min-h-[44px]"
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pkp-rel">{t("parentPickup.relationLabel")}</Label>
                  <Input
                    id="pkp-rel"
                    value={pRelation}
                    onChange={(e) => setPRelation(e.target.value)}
                    placeholder={t("parentPickup.relationHint")}
                    className="min-h-[44px]"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pkp-phone">{t("common.phone")}</Label>
                  <Input
                    id="pkp-phone"
                    value={pPhone}
                    onChange={(e) => setPPhone(e.target.value)}
                    className="min-h-[44px]"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px]"
                  onClick={() => setPersonModalOpen(false)}
                >
                  {t("common.cancel")}
                </Button>
                <Button type="submit" className="min-h-[44px]" disabled={createPerson.isPending}>
                  {t("parentPickup.savePerson")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Create Share Link Dialog */}
        <Dialog open={linkModalOpen} onOpenChange={setLinkModalOpen}>
          <DialogContent>
            <DialogTitle>{t("parentPickup.modalLinkTitle")}</DialogTitle>
            <DialogDescription>{t("parentPickup.modalLinkDesc")}</DialogDescription>

            <form onSubmit={handleCreateLink} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="lnk-child">{t("parentPickup.childLabel")}</Label>
                <select
                  id="lnk-child"
                  value={lStudentId || primaryChildId}
                  onChange={(e) => setLStudentId(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                >
                  {children.map((c) => (
                    <option key={c.student.id} value={c.student.id}>
                      {c.student.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lnk-label">{t("parentPickup.linkLabelField")}</Label>
                <Input
                  id="lnk-label"
                  value={lLabel}
                  onChange={(e) => setLLabel(e.target.value)}
                  placeholder={t("parentPickup.linkLabelHint")}
                  className="min-h-[44px]"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lnk-exp">{t("parentPickup.expiryField")}</Label>
                <select
                  id="lnk-exp"
                  value={lHours}
                  onChange={(e) => setLHours(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                >
                  {[2, 6, 12, 24].map((h) => (
                    <option key={h} value={h}>
                      {t("parentPickup.hoursUnit", { count: h })}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px]"
                  onClick={() => setLinkModalOpen(false)}
                >
                  {t("common.cancel")}
                </Button>
                <Button type="submit" className="min-h-[44px]" disabled={createLink.isPending}>
                  {t("parentPickup.generateBtn")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(v) => !v && setDeleteTarget(null)}
          title={t("common.confirmDeleteTitle", {
            item:
              deleteTarget?.kind === "person"
                ? deleteTarget.item.name
                : deleteTarget?.item.label ?? "",
          })}
          description={t("common.confirmDeleteDesc")}
          confirmLabel={t("common.delete")}
          onConfirm={async () => {
            if (!deleteTarget) return;
            if (deleteTarget.kind === "person") {
              const snap = { ...deleteTarget.item } as unknown as Record<string, unknown>;
              const name = deleteTarget.item.name;
              await deletePerson.mutateAsync(deleteTarget.item.id);
              showUndoToast({
                message: t("common.deleted", { item: name }),
                undoLabel: t("common.undo"),
                onUndo: async () => {
                  await restorePerson.mutateAsync(snap);
                  toast.success(t("common.restored", { item: name }));
                },
              });
            } else {
              const snap = { ...deleteTarget.item } as unknown as Record<string, unknown>;
              const label = deleteTarget.item.label;
              await deleteLink.mutateAsync(deleteTarget.item.id);
              showUndoToast({
                message: t("common.deleted", { item: label }),
                undoLabel: t("common.undo"),
                onUndo: async () => {
                  await restoreLink.mutateAsync(snap);
                  toast.success(t("common.restored", { item: label }));
                },
              });
            }
          }}
        />
      </RouteGuard>
    </ParentAppShell>
  );
}
