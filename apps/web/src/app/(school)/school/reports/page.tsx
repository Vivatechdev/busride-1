"use client";

import React, { useState } from "react";
import { Download, Printer } from "lucide-react";
import { useSchoolReports } from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import {
  AreaTrendChart,
  BarMetricChart,
  Button,
  Card,
  CardContent,
  ChartCard,
  RouteGuard,
  ScreenStateBoundary,
  exportRowsToCsv,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";

export default function SchoolReportsPage() {
  const { t } = useTranslation();
  const schoolId = useActiveSchoolId();
  const [range, setRange] = useState<"weekly" | "monthly">("weekly");
  const { data: res, isLoading, isError, refetch } = useSchoolReports(schoolId, range);
  const report = res?.data;

  const handleExportCsv = () => {
    if (!report) return;
    const headers = t("schoolReports.csvHeaders", { returnObjects: true }) as string[];
    exportRowsToCsv(
      `busride-school-report-${range}.csv`,
      Array.isArray(headers) ? headers : ["Period", "On-Time %", "Calls Avoided", "Parent Activation %"],
      report.series.map((s) => [s.period, s.onTimePct, s.callsAvoided, s.parentActivationPct]),
    );
  };

  return (
    <RouteGuard permission="reports:view">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {t("schoolReports.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("schoolReports.subtitle")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={range === "weekly" ? "default" : "outline"}
              onClick={() => setRange("weekly")}
            >
              {t("schoolReports.weekly")}
            </Button>
            <Button
              size="sm"
              variant={range === "monthly" ? "default" : "outline"}
              onClick={() => setRange("monthly")}
            >
              {t("schoolReports.monthly")}
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportCsv}>
              <Download className="h-4 w-4" />
              {t("common.exportCsv")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              {t("schoolReports.printPdf")}
            </Button>
          </div>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          isEmpty={!report}
          onRetry={() => void refetch()}
        >
          {report && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground">{t("schoolReports.avgOnTime")}</p>
                    <p className="mt-1 text-2xl font-extrabold text-status-ontime">
                      {report.kpis.avgOnTimePct}%
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground">{t("schoolReports.callsAvoided")}</p>
                    <p className="mt-1 text-2xl font-extrabold text-primary">
                      {report.kpis.callsAvoidedTotal}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground">
                      {t("schoolReports.parentActivation")}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-foreground">
                      {report.kpis.parentActivationPct}%
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground">{t("schoolReports.activeRiders")}</p>
                    <p className="mt-1 text-2xl font-extrabold text-foreground">
                      {report.kpis.activeRiders}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <ChartCard
                  title={t("schoolReports.onTimeChartTitle")}
                  description={t("schoolReports.trendDesc", {
                    range:
                      range === "weekly" ? t("schoolReports.weekly") : t("schoolReports.monthly"),
                  })}
                >
                  <AreaTrendChart
                    data={report.series}
                    xKey="period"
                    yKey="onTimePct"
                    seriesLabel={t("schoolReports.onTimeSeries")}
                  />
                </ChartCard>
                <ChartCard
                  title={t("schoolReports.callsChartTitle")}
                  description={t("schoolReports.callsChartDesc")}
                >
                  <BarMetricChart
                    data={report.series}
                    xKey="period"
                    yKey="callsAvoided"
                    seriesLabel={t("schoolReports.callsSeries")}
                  />
                </ChartCard>
              </div>
            </div>
          )}
        </ScreenStateBoundary>
      </div>
    </RouteGuard>
  );
}
