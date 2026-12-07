"use client";

import React, { useState } from "react";
import { Megaphone } from "lucide-react";
import { useAnnouncements, useParentChildren, type Announcement } from "@busride/api-client";
import { formatDateTime, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  RouteGuard,
  ScreenStateBoundary,
} from "@busride/ui/parent-ui";
import { ParentAppShell } from "@/components/parent-shell";

export default function ParentAnnouncementsPage() {
  const { t, i18n } = useTranslation();
  const { data: childrenRes } = useParentChildren("grd_001");
  const schoolId = childrenRes?.data?.[0]?.school.id ?? "sch_lagos_prep";
  const { data: res, isLoading, isError, refetch } = useAnnouncements({ schoolId, pageSize: 50 });
  const [selected, setSelected] = useState<Announcement | null>(null);

  const items = res?.data ?? [];

  return (
    <ParentAppShell>
      <RouteGuard permission="parent:announcements:view">
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {t("parentAnnouncements.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("parentAnnouncements.subtitle")}</p>
          </div>

          <ScreenStateBoundary
            isLoading={isLoading}
            isError={isError}
            isEmpty={items.length === 0}
            onRetry={() => void refetch()}
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0">
              {items.map((ann) => (
                <Card key={ann.id} className="flex min-w-0 flex-col justify-between overflow-hidden">
                  <CardContent className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                          <Megaphone className="h-4 w-4" />
                        </span>
                        <h3 className="min-w-0 break-words text-sm font-bold leading-snug text-foreground sm:text-base">
                          {ann.title}
                        </h3>
                      </div>
                      <Badge variant="soft" className="max-w-full whitespace-normal text-left">
                        {ann.audienceTarget}
                      </Badge>
                    </div>
                    <p className="line-clamp-3 break-words text-sm text-muted-foreground">
                      {ann.body}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                      <span className="font-mono text-muted-foreground">
                        {formatDateTime(ann.scheduledAt, {
                          locale: i18n.language,
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="min-h-[44px]"
                        onClick={() => setSelected(ann)}
                      >
                        {t("parentAnnouncements.readMore")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScreenStateBoundary>
        </div>

        <Dialog open={Boolean(selected)} onOpenChange={(v) => !v && setSelected(null)}>
          <DialogContent>
            <DialogTitle>{selected?.title}</DialogTitle>
            <DialogDescription>
              {selected
                ? `${selected.audienceTarget} · ${formatDateTime(selected.scheduledAt, {
                    locale: i18n.language,
                  })}`
                : ""}
            </DialogDescription>
            <p className="mt-4 text-sm leading-relaxed text-foreground">{selected?.body}</p>
            <div className="mt-6 flex justify-end">
              <Button className="min-h-[44px]" onClick={() => setSelected(null)}>
                {t("parentAnnouncements.closeNotice")}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </RouteGuard>
    </ParentAppShell>
  );
}
