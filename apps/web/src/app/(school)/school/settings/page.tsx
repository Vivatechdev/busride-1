"use client";

import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { useSchoolSettings, useUpdateSchoolSettings, type SchoolSettings } from "@busride/api-client";
import { SUPPORTED_LOCALES, useTranslation } from "@busride/i18n";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  RouteGuard,
  ScreenStateBoundary,
  toast,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";

const BRAND_SWATCHES = ["#F97316", "#EA580C", "#0284C7", "#16A34A", "#9333EA", "#1E293B"];

export default function SchoolSettingsPage() {
  const { t } = useTranslation();
  const schoolId = useActiveSchoolId();
  const { data: res, isLoading, isError, refetch } = useSchoolSettings(schoolId);
  const updateSettings = useUpdateSchoolSettings();

  const [form, setForm] = useState<SchoolSettings | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (res?.data) {
      setForm(res.data);
      setDirty(false);
    }
  }, [res]);

  const patchField = <K extends keyof SchoolSettings>(key: K, value: SchoolSettings[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setDirty(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    await updateSettings.mutateAsync(form);
    setDirty(false);
    toast.success(t("schoolSettings.toastSaved"));
  };

  return (
    <RouteGuard permission="school_settings:manage">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {t("schoolSettings.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("schoolSettings.subtitle")}</p>
          </div>
          {dirty && (
            <span className="rounded-full bg-status-delayed-bg px-3 py-1 text-xs font-semibold text-status-delayed">
              {t("schoolSettings.unsaved")}
            </span>
          )}
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={!form}
          onRetry={() => void refetch()}
        >
          {form && (
            <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{t("schoolSettings.profileTitle")}</CardTitle>
                  <CardDescription>{t("schoolSettings.profileDesc")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-name">{t("schoolSettings.schoolName")}</Label>
                    <Input
                      id="set-name"
                      value={form.name}
                      onChange={(e) => patchField("name", e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="set-city">{t("schoolSettings.city")}</Label>
                      <Input
                        id="set-city"
                        value={form.city}
                        onChange={(e) => patchField("city", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="set-phone">{t("schoolSettings.deskPhone")}</Label>
                      <Input
                        id="set-phone"
                        value={form.phone}
                        onChange={(e) => patchField("phone", e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-addr">{t("schoolSettings.address")}</Label>
                    <Input
                      id="set-addr"
                      value={form.address}
                      onChange={(e) => patchField("address", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-email">{t("schoolSettings.contactEmail")}</Label>
                    <Input
                      id="set-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => patchField("email", e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{t("schoolSettings.brandingTitle")}</CardTitle>
                  <CardDescription>{t("schoolSettings.brandingDesc")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-2xl text-base font-extrabold text-white shadow-sm"
                      style={{ backgroundColor: form.primaryColor }}
                    >
                      {form.logoText}
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <Label htmlFor="set-logo">{t("schoolSettings.logoMonogram")}</Label>
                      <Input
                        id="set-logo"
                        maxLength={3}
                        value={form.logoText}
                        onChange={(e) => patchField("logoText", e.target.value.toUpperCase())}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t("schoolSettings.brandColor")}</Label>
                    <div className="flex flex-wrap items-center gap-2">
                      {BRAND_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => patchField("primaryColor", hex)}
                          aria-label={hex}
                          className={`h-8 w-8 rounded-full border-2 transition ${
                            form.primaryColor === hex
                              ? "scale-110 border-foreground"
                              : "border-transparent"
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      <Input
                        value={form.primaryColor}
                        onChange={(e) => patchField("primaryColor", e.target.value)}
                        className="h-8 w-28 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="set-delay">{t("schoolSettings.delayMinutes")}</Label>
                      <Input
                        id="set-delay"
                        type="number"
                        min={2}
                        max={45}
                        value={form.delayThresholdMinutes}
                        onChange={(e) =>
                          patchField("delayThresholdMinutes", Number(e.target.value))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="set-geo">{t("schoolSettings.geofenceMeters")}</Label>
                      <Input
                        id="set-geo"
                        type="number"
                        min={50}
                        max={500}
                        value={form.geofenceRadiusMeters}
                        onChange={(e) =>
                          patchField("geofenceRadiusMeters", Number(e.target.value))
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="set-lang">{t("schoolSettings.defaultLanguage")}</Label>
                    <select
                      id="set-lang"
                      value={form.defaultLanguage}
                      onChange={(e) =>
                        patchField(
                          "defaultLanguage",
                          e.target.value as SchoolSettings["defaultLanguage"],
                        )
                      }
                      className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                    >
                      {SUPPORTED_LOCALES.map((loc) => (
                        <option key={loc.code} value={loc.code}>
                          {loc.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-2">
                    <Button type="submit" disabled={updateSettings.isPending}>
                      <Save className="h-4 w-4" />
                      {t("schoolSettings.saveSettings")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </form>
          )}
        </ScreenStateBoundary>
      </div>
    </RouteGuard>
  );
}
