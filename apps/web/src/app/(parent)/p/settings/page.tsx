"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarX2, History, LogOut, Megaphone, Moon, Sun, Users } from "lucide-react";
import {
  useParentChildren,
  useParentPreferences,
  useUpdateParentPreferences,
  type ParentNotificationPrefs,
} from "@busride/api-client";
import { SUPPORTED_LOCALES, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  RouteGuard,
  ScreenStateBoundary,
  Switch,
  toast,
  useAuth,
  useTheme,
} from "@busride/ui/parent-ui";
import { ParentAppShell } from "@/components/parent-shell";

export default function ParentSettingsPage() {
  const { t, i18n } = useTranslation();
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { data: childrenRes } = useParentChildren("grd_001");
  const { data: prefsRes, isLoading, isError, refetch } = useParentPreferences();
  const updatePrefs = useUpdateParentPreferences();

  const [prefs, setPrefs] = useState<ParentNotificationPrefs>({
    pushEnabled: true,
    whatsappEnabled: true,
    smsEnabled: false,
    approachingMinutes: 5,
  });

  useEffect(() => {
    if (prefsRes?.data) setPrefs(prefsRes.data);
  }, [prefsRes]);

  const children = childrenRes?.data ?? [];

  const handleSave = async () => {
    await updatePrefs.mutateAsync(prefs);
    toast.success(t("parentSettings.toastSaved"));
  };

  return (
    <ParentAppShell>
      <RouteGuard permission="parent:settings:manage">
        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
        >
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("parentSettings.title")}
              </h1>
              <p className="text-sm text-muted-foreground">{t("parentSettings.subtitle")}</p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
              <div className="min-w-0 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{t("parentSettings.profileTitle")}</CardTitle>
                    <CardDescription>{user?.email ?? user?.phone}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 text-xs">
                    <div>
                      <p className="text-sm font-bold text-foreground">{user?.name}</p>
                      <p className="text-muted-foreground">{user?.phone}</p>
                    </div>
                    <div className="space-y-1.5">
                      <p className="font-semibold text-foreground">
                        {t("parentSettings.linkedChildren", { count: children.length })}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {children.map((c) => (
                          <Badge key={c.student.id} variant="soft">
                            {c.student.fullName} ({c.student.grade})
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{t("parentHome.quickLinksTitle")}</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 gap-2">
                    <Button variant="outline" className="min-h-[44px] justify-between" asChild>
                      <Link href="/p/history">
                        <span className="flex items-center gap-2">
                          <History className="h-4 w-4 text-primary" />
                          {t("parentHome.tripHistoryLink")}
                        </span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    </Button>
                    <Button variant="outline" className="min-h-[44px] justify-between" asChild>
                      <Link href="/p/absence">
                        <span className="flex items-center gap-2">
                          <CalendarX2 className="h-4 w-4 text-primary" />
                          {t("parentHome.reportAbsenceBtn")}
                        </span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    </Button>
                    <Button variant="outline" className="min-h-[44px] justify-between" asChild>
                      <Link href="/p/pickup">
                        <span className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-primary" />
                          {t("parentHome.pickupPersonsLink")}
                        </span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    </Button>
                    <Button variant="outline" className="min-h-[44px] justify-between" asChild>
                      <Link href="/p/announcements">
                        <span className="flex items-center gap-2">
                          <Megaphone className="h-4 w-4 text-primary" />
                          {t("parentHome.announcementsLink")}
                        </span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{t("parentSettings.languageTitle")}</CardTitle>
                    <CardDescription>{t("parentSettings.languageDesc")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <select
                      aria-label={t("parentSettings.languageTitle")}
                      value={i18n.language}
                      onChange={(e) => void i18n.changeLanguage(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                    >
                      {SUPPORTED_LOCALES.map((loc) => (
                        <option key={loc.code} value={loc.code}>
                          {loc.label}
                        </option>
                      ))}
                    </select>

                    <div className="space-y-2">
                      <Label>{t("parentSettings.themeTitle")}</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant={theme === "light" ? "default" : "outline"}
                          className="min-h-[44px]"
                          onClick={() => setTheme("light")}
                        >
                          <Sun className="h-4 w-4" />
                          {t("parentSettings.lightMode")}
                        </Button>
                        <Button
                          type="button"
                          variant={theme === "dark" ? "default" : "outline"}
                          className="min-h-[44px]"
                          onClick={() => setTheme("dark")}
                        >
                          <Moon className="h-4 w-4" />
                          {t("parentSettings.darkMode")}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{t("parentSettings.notifTitle")}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground">{t("parentSettings.pushLabel")}</p>
                        <p className="text-muted-foreground">{t("parentSettings.pushDesc")}</p>
                      </div>
                      <Switch
                        checked={prefs.pushEnabled}
                        onCheckedChange={(v) => setPrefs((p) => ({ ...p, pushEnabled: v }))}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground">{t("parentSettings.whatsappLabel")}</p>
                        <p className="text-muted-foreground">{t("parentSettings.whatsappDesc")}</p>
                      </div>
                      <Switch
                        checked={prefs.whatsappEnabled}
                        onCheckedChange={(v) => setPrefs((p) => ({ ...p, whatsappEnabled: v }))}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground">{t("parentSettings.smsLabel")}</p>
                        <p className="text-muted-foreground">{t("parentSettings.smsDesc")}</p>
                      </div>
                      <Switch
                        checked={prefs.smsEnabled}
                        onCheckedChange={(v) => setPrefs((p) => ({ ...p, smsEnabled: v }))}
                      />
                    </div>

                    <div className="space-y-1.5 border-t border-border pt-3">
                      <Label htmlFor="p-lead">{t("parentSettings.leadTimeLabel")}</Label>
                      <select
                        id="p-lead"
                        value={prefs.approachingMinutes}
                        onChange={(e) =>
                          setPrefs((p) => ({ ...p, approachingMinutes: Number(e.target.value) }))
                        }
                        className="min-h-[44px] w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                      >
                        {[2, 5, 10].map((m) => (
                          <option key={m} value={m}>
                            {t("parentSettings.minutesBefore", { count: m })}
                          </option>
                        ))}
                      </select>
                    </div>

                    <Button
                      className="min-h-[44px] w-full"
                      onClick={() => void handleSave()}
                      disabled={updatePrefs.isPending}
                    >
                      {t("parentSettings.savePrefs")}
                    </Button>
                  </CardContent>
                </Card>

                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" className="min-h-[44px] flex-1" asChild>
                    <Link href="/login">{t("parentSettings.schoolPortalSwitch")}</Link>
                  </Button>
                  <Button variant="ghost" className="min-h-[44px]" onClick={signOut}>
                    <LogOut className="h-4 w-4" />
                    {t("common.signOut")}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </ScreenStateBoundary>
      </RouteGuard>
    </ParentAppShell>
  );
}
