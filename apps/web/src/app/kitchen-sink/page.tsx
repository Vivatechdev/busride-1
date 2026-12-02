"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowLeft, Bell, Bus, MapPinned, ShieldAlert, Trash2, Users } from "lucide-react";
import {
  subscribeLiveFleetStream,
  useAuditLogs,
  useLiveBuses,
  usePricing,
  useStudents,
  type LiveBusPosition,
  type Student,
} from "@busride/api-client";
import { formatCurrency, formatDateTime, useTranslation } from "@busride/i18n";
import {
  AreaTrendChart,
  Badge,
  BarMetricChart,
  BusRideLogo,
  Button,
  Can,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartCard,
  Checkbox,
  ConfirmDialog,
  DataGrid,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  DrawerContent,
  EmptyState,
  ErrorState,
  Input,
  Label,
  LiveMap,
  LoadingState,
  MaskedField,
  NoPermissionState,
  ScreenStateBoundary,
  StatusPill,
  Stepper,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast,
  useAuth,
} from "@busride/ui";

const SAMPLE_TREND = [
  { day: "Mon", onTime: 92, trips: 42 },
  { day: "Tue", onTime: 95, trips: 44 },
  { day: "Wed", onTime: 89, trips: 44 },
  { day: "Thu", onTime: 96, trips: 45 },
  { day: "Fri", onTime: 94, trips: 43 },
];

export default function KitchenSinkPage() {
  const { t } = useTranslation();
  const { user, startImpersonation } = useAuth();
  const [search, setSearch] = useState("");
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [streamBuses, setStreamBuses] = useState<LiveBusPosition[]>([]);
  const [activeStep, setActiveStep] = useState(1);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [impersonateOpen, setImpersonateOpen] = useState(false);
  const [switchEnabled, setSwitchEnabled] = useState(true);

  const { data: studentsRes, isLoading: studentsLoading, isError: studentsError, refetch } =
    useStudents({
      q: search,
      page: 1,
      pageSize: 600, // Demonstrates >500-row virtualized DataGrid
    });
  const { data: liveRes } = useLiveBuses();
  const { data: pricingRes } = usePricing();
  const { data: auditRes } = useAuditLogs({ page: 1, pageSize: 5 });

  useEffect(() => {
    const unsubscribe = subscribeLiveFleetStream({
      onData: (payload) => setStreamBuses(payload.buses),
    });
    return unsubscribe;
  }, []);

  const buses = streamBuses.length > 0 ? streamBuses : liveRes?.data ?? [];

  type StudentRow = Student & Record<string, unknown>;
  const studentRows = useMemo<StudentRow[]>(
    () => (studentsRes?.data ?? []) as StudentRow[],
    [studentsRes],
  );

  const studentColumns = useMemo<ColumnDef<StudentRow, unknown>[]>(
    () => [
      { accessorKey: "fullName", header: "Student" },
      { accessorKey: "grade", header: "Grade" },
      { accessorKey: "routeId", header: "Route" },
      {
        accessorKey: "pickupCode",
        header: "Guardian Phone (Masked)",
        cell: ({ row }) => (
          <MaskedField
            value={`+234803${row.original.pickupCode}912`}
            kind="phone"
            targetType="student"
            targetId={row.original.id}
            fieldName="guardian_phone"
          />
        ),
      },
      {
        accessorKey: "attendanceToday",
        header: "Today",
        cell: ({ row }) => (
          <Badge variant={row.original.attendanceToday === "absent" ? "danger" : "soft"}>
            {row.original.attendanceToday}
          </Badge>
        ),
      },
    ],
    [],
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                Hub
              </Link>
            </Button>
            <BusRideLogo subtitle="Phase 0 Kitchen Sink" />
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="soft">Role: {user?.role ?? "—"}</Badge>
            <Button
              size="sm"
              variant="outline"
              onClick={() => toast.success("BusRide Orange toast notification triggered!")}
            >
              <Bell className="h-4 w-4" />
              Test Toast
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 md:px-6">
        <ScreenStateBoundary
          isLoading={studentsLoading}
          isError={studentsError}
          onRetry={() => void refetch()}
        >
          {/* 1. Tokens, Buttons, Status Pills, RBAC */}
          <section className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Orange &amp; White Controls + Status Semantics</CardTitle>
                <CardDescription>
                  Buttons, inputs, switches, and accessible status pills (colour + icon + label).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex flex-wrap gap-2">
                  <Button>Primary Orange</Button>
                  <Button variant="soft">Soft Tint</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="destructive">Destructive</Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <StatusPill status="on_time" />
                  <StatusPill status="delayed" />
                  <StatusPill status="silent" />
                  <StatusPill status="stale" />
                  <StatusPill status="completed" />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="ks-input">Route search input</Label>
                    <Input id="ks-input" placeholder="Lekki Phase 1 Express" />
                  </div>
                  <div className="flex items-end gap-4 pb-2">
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <Switch checked={switchEnabled} onCheckedChange={setSwitchEnabled} />
                      Live alerts
                    </label>
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <Checkbox defaultChecked />
                      SMS fallback
                    </label>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-surface-subtle p-3 text-xs">
                  <span className="font-semibold">RBAC &lt;Can&gt; Check: </span>
                  <Can
                    permission="billing:refund"
                    fallback={
                      <span className="text-status-silent">
                        Current role cannot issue billing refunds (`billing:refund` hidden).
                      </span>
                    }
                  >
                    <span className="text-status-ontime">
                      `billing:refund` granted for your current role.
                    </span>
                  </Can>
                </div>
              </CardContent>
            </Card>

            {/* 2. Overlays: Stepper, Drawer, Dialog, ConfirmDialog */}
            <Card>
              <CardHeader>
                <CardTitle>Stepper, Drawer &amp; Dangerous Action Dialogs</CardTitle>
                <CardDescription>
                  Typed confirmation, required reason field, and audit-logged PII reveal.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <Stepper
                  activeStep={activeStep}
                  steps={[
                    { id: "csv", label: "Upload CSV" },
                    { id: "map", label: "Map Columns" },
                    { id: "confirm", label: "Confirm" },
                  ]}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveStep((s) => (s + 1) % 4)}
                  >
                    Advance Step ({activeStep}/3)
                  </Button>

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline">
                        Open Drawer
                      </Button>
                    </DialogTrigger>
                    <DrawerContent>
                      <DialogTitle>Invoice Detail Drawer</DialogTitle>
                      <DialogDescription>
                        Slide-over drawer reading sample pricing via Intl.NumberFormat.
                      </DialogDescription>
                      <div className="mt-6 space-y-3 text-sm">
                        {(pricingRes?.data.plans ?? []).map((plan) => (
                          <div
                            key={plan.id}
                            className="flex items-center justify-between rounded-xl border border-border p-3"
                          >
                            <div>
                              <p className="font-semibold">{plan.name}</p>
                              <p className="text-xs text-muted-foreground">{plan.busRangeLabel}</p>
                            </div>
                            <span className="font-mono font-bold text-primary">
                              {formatCurrency(plan.pricePerBusMonth)}/bus
                            </span>
                          </div>
                        ))}
                      </div>
                    </DrawerContent>
                  </Dialog>

                  <Button size="sm" variant="destructive" onClick={() => setSuspendOpen(true)}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Typed Confirm
                  </Button>

                  <Button size="sm" variant="soft" onClick={() => setImpersonateOpen(true)}>
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Reason Dialog
                  </Button>
                </div>

                {/* Live Audit Snippet */}
                <div className="space-y-1.5 rounded-xl border border-border bg-surface-subtle p-3">
                  <p className="text-xs font-semibold text-foreground">
                    Latest Audit Entries (Reveal a phone number below to append live):
                  </p>
                  {(auditRes?.data ?? []).slice(0, 3).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between text-[11px] text-muted-foreground"
                    >
                      <span className="truncate">
                        <strong className="text-foreground">{entry.actorName}</strong> ·{" "}
                        {entry.action} ({entry.diffSummary})
                      </span>
                      <span className="shrink-0 font-mono">
                        {formatDateTime(entry.createdAt, { dateStyle: "short", timeStyle: "short" })}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </section>

          {/* 3. LiveMap + SSE Simulator */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
                  <MapPinned className="h-5 w-5 text-primary" />
                  LiveMap (5s SSE Simulator + Rotated Markers + Stale State)
                </h2>
                <p className="text-xs text-muted-foreground">
                  Trigger delayed / silent / stale GPS edge cases from the Developer Controls drawer.
                </p>
              </div>
              <Badge variant="soft">{buses.length} active routes</Badge>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <LiveMap
                  buses={buses}
                  selectedTripId={selectedTripId}
                  onSelectBus={(b) => setSelectedTripId(b.tripId)}
                />
              </div>
              <Card className="h-[420px] overflow-y-auto">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Bus className="h-4 w-4 text-primary" />
                    Active Buses
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {buses.map((bus) => (
                    <button
                      key={bus.tripId}
                      type="button"
                      onClick={() => setSelectedTripId(bus.tripId)}
                      className="flex w-full items-center justify-between rounded-xl border border-border p-2.5 text-left transition hover:border-primary/40 hover:bg-primary-soft/50"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground">{bus.busLabel}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {bus.nextStopName}
                        </p>
                      </div>
                      <StatusPill status={bus.status} />
                    </button>
                  ))}
                </CardContent>
              </Card>
            </div>
          </section>

          {/* 4. Recharts */}
          <section className="grid gap-6 md:grid-cols-2">
            <ChartCard title="Weekly On-Time Rate (%)" description="Sample operational telemetry">
              <AreaTrendChart data={SAMPLE_TREND} xKey="day" yKey="onTime" seriesLabel="On-time %" />
            </ChartCard>
            <ChartCard title="Daily Completed Trips" description="Sample trip volume across fleet">
              <BarMetricChart data={SAMPLE_TREND} xKey="day" yKey="trips" seriesLabel="Trips" />
            </ChartCard>
          </section>

          {/* 5. Virtualized 600-Row DataGrid */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
                <Users className="h-5 w-5 text-primary" />
                Virtualized DataGrid ({studentRows.length} seeded students)
              </h2>
            </div>

            <DataGrid
              data={studentRows}
              columns={studentColumns}
              searchValue={search}
              onSearchChange={setSearch}
              searchPlaceholder="Filter 600 students by name, grade, or code…"
              csvFilename="busride-students-sample.csv"
              bulkActions={[
                {
                  label: "Notify Guardians",
                  onClick: (rows) =>
                    toast.success(`Queued sample notification for ${rows.length} students.`),
                },
              ]}
            />
          </section>

          {/* 6. Tabs: All 4 Mandatory Screen States */}
          <section>
            <Card>
              <CardHeader>
                <CardTitle>Mandatory 4-State Previews</CardTitle>
                <CardDescription>
                  Every BusRide screen implements these four states (also toggleable globally in
                  Developer Controls).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="loading">
                  <TabsList>
                    <TabsTrigger value="loading">Loading</TabsTrigger>
                    <TabsTrigger value="empty">Empty</TabsTrigger>
                    <TabsTrigger value="error">Error</TabsTrigger>
                    <TabsTrigger value="forbidden">No Permission (403)</TabsTrigger>
                  </TabsList>
                  <TabsContent value="loading">
                    <LoadingState rows={3} />
                  </TabsContent>
                  <TabsContent value="empty">
                    <EmptyState action={<Button size="sm">Create first record</Button>} />
                  </TabsContent>
                  <TabsContent value="error">
                    <ErrorState onRetry={() => toast.info("Retrying request…")} />
                  </TabsContent>
                  <TabsContent value="forbidden">
                    <NoPermissionState requiredPermission="billing:refund" />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </section>
        </ScreenStateBoundary>
      </main>

      <ConfirmDialog
        open={suspendOpen}
        onOpenChange={setSuspendOpen}
        title="Suspend School Tenant"
        description="Suspending pauses live bus notifications for all guardians of this school."
        confirmLabel="Suspend School"
        typePhrase="SUSPEND"
        onConfirm={() => {
          toast.warning("Simulated school suspension logged.");
        }}
      />

      <ConfirmDialog
        open={impersonateOpen}
        onOpenChange={setImpersonateOpen}
        title="Impersonate School Owner"
        description="You are about to view the School Admin console as Dr. Folake Akinyemi."
        confirmLabel="Start Impersonation"
        destructive={false}
        requireReason
        onConfirm={(reason) => {
          startImpersonation(
            {
              id: "usr_school_owner",
              name: "Dr. Folake Akinyemi",
              email: "owner@lekki-heights.edu.ng",
              phone: "+2348039101111",
              role: "school_owner",
              surface: "school",
              schoolId: "sch_lagos_prep",
              status: "active",
              twoFactorEnabled: true,
              lastActiveAt: new Date().toISOString(),
            },
            reason ?? "Support check",
          );
          toast.info("Impersonation banner activated!");
        }}
      />
    </div>
  );
}
