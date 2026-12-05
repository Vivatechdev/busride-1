"use client";

import React, { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { CreditCard } from "lucide-react";
import { useInvoices, usePricing, useSchools, type Invoice } from "@busride/api-client";
import { formatCurrency, formatDateTime, useTranslation } from "@busride/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DataGrid,
  RouteGuard,
  ScreenStateBoundary,
  toast,
} from "@busride/ui";
import { useActiveSchoolId } from "@/components/school-shell";

type InvoiceRow = Invoice & Record<string, unknown>;

export default function SchoolBillingPage() {
  const { t, i18n } = useTranslation();
  const schoolId = useActiveSchoolId();
  const { data: schoolsRes } = useSchools({ pageSize: 20 });
  const { data: pricingRes } = usePricing();
  const { data: invoicesRes, isLoading, isError, refetch } = useInvoices({
    schoolId,
    pageSize: 60,
  });

  const school = (schoolsRes?.data ?? []).find((s) => s.id === schoolId) ?? schoolsRes?.data[0];
  const activePlan =
    pricingRes?.data.plans.find((p) => p.id === (school?.planId ?? "enterprise")) ??
    pricingRes?.data.plans[0];
  const invoices = (invoicesRes?.data ?? []) as InvoiceRow[];

  const columns = useMemo<ColumnDef<InvoiceRow, unknown>[]>(
    () => [
      {
        accessorKey: "invoiceNumber",
        header: t("schoolBilling.colInvoice"),
        cell: ({ row }) => <span className="font-mono font-semibold">{row.original.invoiceNumber}</span>,
      },
      { accessorKey: "planId", header: t("schoolBilling.colPlan") },
      {
        accessorKey: "amountNgn",
        header: t("schoolBilling.colAmount"),
        cell: ({ row }) => (
          <span className="font-mono font-bold">
            {formatCurrency(row.original.amountNgn, undefined, i18n.language)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: t("schoolBilling.colStatus"),
        cell: ({ row }) => (
          <Badge
            variant={
              row.original.status === "overdue"
                ? "danger"
                : row.original.status === "paid"
                  ? "soft"
                  : "outline"
            }
          >
            {t(`status.${row.original.status}`)}
          </Badge>
        ),
      },
      {
        accessorKey: "dueAt",
        header: t("schoolBilling.colDueDate"),
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {formatDateTime(row.original.dueAt, {
              locale: i18n.language,
              dateStyle: "medium",
              timeStyle: undefined,
            })}
          </span>
        ),
      },
    ],
    [i18n.language, t],
  );

  return (
    <RouteGuard permission="school_billing:view">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {t("schoolBilling.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("schoolBilling.subtitle")}</p>
        </div>

        <ScreenStateBoundary
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
        >
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{t("schoolBilling.currentPlan")}</CardTitle>
                    <Badge variant="soft">{activePlan?.name ?? "—"}</Badge>
                  </div>
                  <CardDescription>{school?.name}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="text-2xl font-extrabold text-foreground">
                    {activePlan
                      ? formatCurrency(activePlan.pricePerBusMonth, undefined, i18n.language)
                      : "—"}
                    <span className="text-xs font-normal text-muted-foreground">
                      {" "}
                      {t("schoolBilling.perBusMonth")}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("schoolBilling.activeFleet", {
                      count: school?.busCount ?? 0,
                      range: activePlan?.busRangeLabel ?? "",
                    })}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CreditCard className="h-4 w-4 text-primary" />
                    {t("schoolBilling.paymentMethod")}
                  </CardTitle>
                  <CardDescription>{t("schoolBilling.onlineLater")}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-muted-foreground">
                    <p className="font-semibold text-foreground">
                      {t("schoolBilling.placeholderMethod")}
                    </p>
                    <p>{t("schoolBilling.termlyBursar")}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toast.info(t("schoolBilling.gatewayToast"))}
                  >
                    {t("schoolBilling.updateMethod")}
                  </Button>
                </CardContent>
              </Card>
            </div>

            <DataGrid
              data={invoices}
              columns={columns}
              csvFilename="busride-school-invoices.csv"
              enableRowSelection={false}
            />
          </div>
        </ScreenStateBoundary>
      </div>
    </RouteGuard>
  );
}
