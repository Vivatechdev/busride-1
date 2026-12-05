"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Bus, CalendarX2, MapPin, Route as RouteIcon, ShieldCheck, Users } from "lucide-react";
import { useStudentDetail } from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  MaskedField,
  RouteGuard,
  ScreenStateBoundary,
} from "@busride/ui";

export default function SchoolStudentDetailPage() {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const studentId = String(params.id ?? "");
  const { data: res, isLoading, isError, refetch } = useStudentDetail(studentId);
  const detail = res?.data;

  return (
    <RouteGuard permission="students:view">
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/school/students">
              <ArrowLeft className="h-4 w-4" />
              {t("schoolStudentDetail.backStudents")}
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-extrabold text-foreground">
              {detail?.student.fullName ?? t("schoolStudentDetail.defaultTitle")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {detail
                ? `${detail.student.grade} · ${t("schoolStudentDetail.pickupCode", { code: detail.student.pickupCode })}`
                : ""}
            </p>
          </div>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={!detail}
          onRetry={() => void refetch()}
        >
          {detail && (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Profile & Route Assignment */}
              <div className="min-w-0 space-y-4 lg:col-span-5">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{detail.student.fullName}</CardTitle>
                      <Badge variant={detail.student.attendanceToday === "absent" ? "danger" : "soft"}>
                        {t(`status.${detail.student.attendanceToday}`)}
                      </Badge>
                    </div>
                    <CardDescription>{detail.student.grade}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div className="flex items-center justify-between rounded-xl bg-surface-subtle p-3">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <RouteIcon className="h-4 w-4 text-primary" />
                        {t("schoolStudentDetail.assignedRoute")}
                      </span>
                      <span className="font-bold text-foreground">
                        {detail.route
                          ? `${detail.route.code} · ${detail.route.name}`
                          : t("common.unassigned")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-surface-subtle p-3">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-4 w-4 text-primary" />
                        {t("schoolStudentDetail.boardingStop")}
                      </span>
                      <span className="font-bold text-foreground">
                        {detail.stop ? `${detail.stop.name} (${detail.stop.scheduledTime})` : "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-surface-subtle p-3">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <Bus className="h-4 w-4 text-primary" />
                        {t("schoolStudentDetail.assignedBus")}
                      </span>
                      <span className="font-bold text-foreground">
                        {detail.bus ? `${detail.bus.label} (${detail.bus.plateNumber})` : "—"}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Authorised Pickup Persons */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      {t("schoolStudentDetail.pickupPersonsTitle", {
                        count: detail.pickupPersons.length,
                      })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs">
                    {detail.pickupPersons.length === 0 ? (
                      <p className="text-muted-foreground">
                        {t("schoolStudentDetail.noPickupPersons")}
                      </p>
                    ) : (
                      detail.pickupPersons.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-xl border border-border p-3"
                        >
                          <div>
                            <p className="font-bold text-foreground">{p.name}</p>
                            <p className="text-muted-foreground">{p.relationship}</p>
                          </div>
                          <MaskedField
                            value={p.phone}
                            kind="phone"
                            targetType="pickup_person"
                            targetId={p.id}
                            fieldName="phone"
                          />
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Guardians & Absence History */}
              <div className="min-w-0 space-y-4 lg:col-span-7">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Users className="h-4 w-4 text-primary" />
                      {t("schoolStudentDetail.guardiansTitle", {
                        count: detail.guardians.length,
                      })}
                    </CardTitle>
                    <CardDescription>{t("schoolStudentDetail.guardiansDesc")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    {detail.guardians.map((g) => (
                      <div key={g.id} className="space-y-2 rounded-xl border border-border p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-foreground">{g.name}</span>
                          <Badge variant={g.verified ? "soft" : "outline"}>
                            {g.verified
                              ? t("status.verified")
                              : t("status.pendingVerification")}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                          <span>{t("schoolStudentDetail.phoneLabel")}</span>
                          <MaskedField
                            value={g.phone}
                            kind="phone"
                            targetType="guardian"
                            targetId={g.id}
                            fieldName="phone"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                          <span>{t("schoolStudentDetail.addressLabel")}</span>
                          <MaskedField
                            value={g.address}
                            kind="address"
                            targetType="guardian"
                            targetId={g.id}
                            fieldName="address"
                          />
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CalendarX2 className="h-4 w-4 text-primary" />
                      {t("schoolStudentDetail.absencesTitle", {
                        count: detail.absences.length,
                      })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    {detail.absences.length === 0 ? (
                      <p className="text-muted-foreground">
                        {t("schoolStudentDetail.noAbsences")}
                      </p>
                    ) : (
                      detail.absences.map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between rounded-xl border border-border p-3"
                        >
                          <div>
                            <p className="font-bold text-foreground">{a.date}</p>
                            <p className="text-muted-foreground">
                              {a.reason} ·{" "}
                              {t("schoolStudentDetail.reportedBy", { name: a.reportedBy })}
                            </p>
                          </div>
                          <Badge variant="soft">{t(`status.${a.status}`)}</Badge>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </ScreenStateBoundary>
      </div>
    </RouteGuard>
  );
}
