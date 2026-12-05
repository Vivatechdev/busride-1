"use client";

import React, { useState } from "react";
import { CalendarClock, Megaphone, Send, Trash2 } from "lucide-react";
import {
  useAnnouncements,
  useCreateAnnouncement,
  useDeleteRecord,
  useRestoreRecord,
  useRoutes,
  type Announcement,
} from "@busride/api-client";
import { formatDateTime, useTranslation } from "@busride/i18n";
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
  RouteGuard,
  ScreenStateBoundary,
  showUndoToast,
  toast,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";

export default function SchoolAnnouncementsPage() {
  const { t, i18n } = useTranslation();
  const schoolId = useActiveSchoolId();
  const { data: res, isLoading, isError, refetch } = useAnnouncements({ schoolId, pageSize: 50 });
  const { data: routesRes } = useRoutes({ pageSize: 50 });
  const createAnnouncement = useCreateAnnouncement();
  const deleteAnnouncement = useDeleteRecord("announcements");
  const restoreAnnouncement = useRestoreRecord("announcements");
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Announcement["audience"]>("all");
  const [audienceTarget, setAudienceTarget] = useState("All Guardians");
  const [scheduleMode, setScheduleMode] = useState<"now" | "later">("now");
  const [scheduledAt, setScheduledAt] = useState("");

  const routes = routesRes?.data ?? [];
  const items = res?.data ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    await createAnnouncement.mutateAsync({
      schoolId,
      title: title.trim(),
      body: body.trim(),
      audience,
      audienceTarget: audience === "all" ? "All Guardians" : audienceTarget,
      status: scheduleMode === "later" ? "scheduled" : "sent",
      scheduledAt:
        scheduleMode === "later" && scheduledAt
          ? new Date(scheduledAt).toISOString()
          : new Date().toISOString(),
    });
    toast.success(
      scheduleMode === "later"
        ? t("schoolAnnouncements.toastScheduled")
        : t("schoolAnnouncements.toastSent"),
    );
    setTitle("");
    setBody("");
  };

  return (
    <RouteGuard permission="announcements:view">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {t("schoolAnnouncements.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("schoolAnnouncements.subtitle")}</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Can permission="announcements:manage">
            <Card className="min-w-0 lg:col-span-5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Megaphone className="h-4 w-4 text-primary" />
                  {t("schoolAnnouncements.composeTitle")}
                </CardTitle>
                <CardDescription>{t("schoolAnnouncements.composeDesc")}</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ann-title">{t("schoolAnnouncements.titleLabel")}</Label>
                    <Input
                      id="ann-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={t("schoolAnnouncements.titlePlaceholder")}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="ann-aud">{t("schoolAnnouncements.audienceLabel")}</Label>
                      <select
                        id="ann-aud"
                        value={audience}
                        onChange={(e) => {
                          const next = e.target.value as Announcement["audience"];
                          setAudience(next);
                          if (next === "all") setAudienceTarget("All Guardians");
                          if (next === "route") setAudienceTarget(routes[0]?.name ?? "Route 1");
                          if (next === "grade") setAudienceTarget("Primary 4");
                        }}
                        className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-xs text-foreground"
                      >
                        <option value="all">{t("schoolAnnouncements.allGuardians")}</option>
                        <option value="route">{t("schoolAnnouncements.byRoute")}</option>
                        <option value="grade">{t("schoolAnnouncements.byClass")}</option>
                      </select>
                    </div>

                    {audience !== "all" && (
                      <div className="space-y-1.5">
                        <Label htmlFor="ann-target">{t("schoolAnnouncements.targetLabel")}</Label>
                        {audience === "route" ? (
                          <select
                            id="ann-target"
                            value={audienceTarget}
                            onChange={(e) => setAudienceTarget(e.target.value)}
                            className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-xs text-foreground"
                          >
                            {routes.map((r) => (
                              <option key={r.id} value={r.name}>
                                {r.code} · {r.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Input
                            id="ann-target"
                            value={audienceTarget}
                            onChange={(e) => setAudienceTarget(e.target.value)}
                          />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="ann-body">{t("schoolAnnouncements.messageLabel")}</Label>
                    <textarea
                      id="ann-body"
                      rows={4}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder={t("schoolAnnouncements.messagePlaceholder")}
                      required
                      className="w-full rounded-xl border border-input bg-surface p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      size="sm"
                      variant={scheduleMode === "now" ? "default" : "outline"}
                      onClick={() => setScheduleMode("now")}
                    >
                      {t("schoolAnnouncements.sendNow")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={scheduleMode === "later" ? "default" : "outline"}
                      onClick={() => setScheduleMode("later")}
                    >
                      <CalendarClock className="h-3.5 w-3.5" />
                      {t("schoolAnnouncements.schedule")}
                    </Button>
                    {scheduleMode === "later" && (
                      <Input
                        type="datetime-local"
                        value={scheduledAt}
                        onChange={(e) => setScheduledAt(e.target.value)}
                        className="h-9 flex-1 text-xs"
                      />
                    )}
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createAnnouncement.isPending}
                  >
                    <Send className="h-4 w-4" />
                    {scheduleMode === "later"
                      ? t("schoolAnnouncements.scheduleBtn")
                      : t("schoolAnnouncements.sendBtn")}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </Can>

          <div className="min-w-0 space-y-3 lg:col-span-7">
            <ScreenStateBoundary
              isLoading={isLoading}
              isError={isError}
              isEmpty={items.length === 0}
              onRetry={() => void refetch()}
            >
              {items.map((ann) => (
                <Card key={ann.id}>
                  <CardContent className="space-y-2 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-foreground">{ann.title}</h3>
                      <div className="flex items-center gap-2">
                        <Badge variant="soft">
                          {ann.audience === "all"
                            ? t("schoolAnnouncements.allGuardians")
                            : ann.audienceTarget}
                        </Badge>
                        <Badge variant={ann.status === "sent" ? "outline" : "default"}>
                          {t(`status.${ann.status}`)}
                        </Badge>
                        <Can permission="announcements:manage">
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={t("common.delete")}
                            className="h-7 w-7 p-0 text-status-silent hover:bg-status-silent-bg"
                            onClick={() => setDeleteTarget(ann)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </Can>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{ann.body}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs text-muted-foreground">
                      <span>
                        {t("schoolAnnouncements.delivered")}{" "}
                        <strong className="text-foreground">{ann.deliveredCount}</strong> ·{" "}
                        {t("schoolAnnouncements.read")}{" "}
                        <strong className="text-foreground">{ann.readCount}</strong>
                      </span>
                      <span className="font-mono">
                        {formatDateTime(ann.scheduledAt, { locale: i18n.language })}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </ScreenStateBoundary>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={t("common.confirmDeleteTitle", { item: deleteTarget?.title ?? "" })}
        description={t("common.confirmDeleteDesc")}
        confirmLabel={t("common.delete")}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const snapshot = { ...deleteTarget } as unknown as Record<string, unknown>;
          const annTitle = deleteTarget.title;
          await deleteAnnouncement.mutateAsync(deleteTarget.id);
          showUndoToast({
            message: t("common.deleted", { item: annTitle }),
            undoLabel: t("common.undo"),
            onUndo: async () => {
              await restoreAnnouncement.mutateAsync(snapshot);
              toast.success(t("common.restored", { item: annTitle }));
            },
          });
        }}
      />
    </RouteGuard>
  );
}
