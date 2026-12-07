"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, MapPin, RefreshCw, ShieldCheck } from "lucide-react";
import {
  useDropoffPass,
  useParentChildren,
  useRegenerateDropoffPass,
} from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  RouteGuard,
  ScreenStateBoundary,
  toast,
} from "@busride/ui/parent-ui";
import { ParentAppShell } from "@/components/parent-shell";
import { QrBadge } from "@/components/qr-badge";

export default function ParentDropoffPassPage() {
  const params = useParams<{ childId: string }>();
  const childId = String(params.childId ?? "stu_001");
  const { t } = useTranslation();

  const { data: childrenRes } = useParentChildren("grd_001");
  const { data: passRes, isLoading, isError, refetch } = useDropoffPass(childId);
  const regenerate = useRegenerateDropoffPass();

  const children = childrenRes?.data ?? [];
  const pass = passRes?.data;

  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!pass?.expiresAt) return;
    const sync = () => {
      const diff = Math.max(0, Math.floor((new Date(pass.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    sync();
    const timer = setInterval(sync, 1000);
    return () => clearInterval(timer);
  }, [pass?.expiresAt]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <ParentAppShell>
      <RouteGuard permission="parent:pass:view">
        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={!pass}
          onRetry={() => void refetch()}
        >
          {pass && (
            <div className="mx-auto max-w-lg space-y-5">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" className="min-h-[44px]" asChild>
                  <Link href="/p/home">
                    <ArrowLeft className="h-4 w-4" />
                    {t("parentPass.backHome")}
                  </Link>
                </Button>
                <h1 className="text-xl font-extrabold text-foreground">{t("parentPass.title")}</h1>
              </div>

              {children.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {children.map((c) => (
                    <Button
                      key={c.student.id}
                      size="sm"
                      variant={c.student.id === childId ? "default" : "outline"}
                      className="min-h-[44px]"
                      asChild
                    >
                      <Link href={`/p/pass/${c.student.id}`}>{c.student.fullName}</Link>
                    </Button>
                  ))}
                </div>
              )}

              <Card className="border-primary/25 shadow-elevated">
                <CardHeader className="text-center">
                  <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg">{pass.studentName}</CardTitle>
                  <CardDescription>
                    {pass.grade} · {pass.schoolName}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-col items-center space-y-5 text-center">
                  <p className="text-xs text-muted-foreground">{t("parentPass.subtitle")}</p>

                  <QrBadge value={pass.qrPayload} size={184} />

                  <div className="w-full rounded-2xl border border-border bg-surface-subtle p-4">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("parentPass.otpTitle")}
                    </p>
                    <p className="mt-1 font-mono text-4xl font-black tracking-[0.28em] text-primary">
                      {pass.code}
                    </p>
                    <div className="mt-3 flex justify-center">
                      <Badge variant={secondsLeft > 0 ? "soft" : "danger"}>
                        {secondsLeft > 0
                          ? t("parentPass.expiresIn", { time: `${mins}:${secs}` })
                          : t("parentPass.expiredLabel")}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex w-full items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-xs">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {t("parentPass.stopLabel")}
                    </span>
                    <strong className="text-foreground">{pass.stopName}</strong>
                  </div>

                  <p className="text-[11px] text-muted-foreground">{t("parentPass.scanHint")}</p>

                  <Button
                    variant="outline"
                    className="min-h-[44px] w-full"
                    disabled={regenerate.isPending}
                    onClick={async () => {
                      await regenerate.mutateAsync(childId);
                      toast.success(t("parentPass.toastRegenerated"));
                    }}
                  >
                    <RefreshCw className="h-4 w-4" />
                    {t("parentPass.regenerateBtn")}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </ScreenStateBoundary>
      </RouteGuard>
    </ParentAppShell>
  );
}
