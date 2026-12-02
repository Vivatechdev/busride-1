"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BellRing,
  Bus,
  Check,
  Clock,
  MapPin,
  Navigation,
  PhoneOff,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import {
  subscribeLiveFleetStream,
  useLiveBuses,
  usePricing,
  type LiveBusPosition,
  type RoleId,
} from "@busride/api-client";
import { formatCurrency, formatMinutesAgo } from "@busride/i18n";
import {
  BusRideLogo,
  Button,
  StatusPill,
  getHomeRouteForRole,
  toast,
  useAuth,
} from "@busride/ui";

export default function HomePage() {
  const router = useRouter();
  const { user, demoUsers, switchUser } = useAuth();
  const { data: liveRes } = useLiveBuses();
  const { data: pricingRes } = usePricing();
  const [streamBuses, setStreamBuses] = useState<LiveBusPosition[]>([]);

  useEffect(() => {
    const unsubscribe = subscribeLiveFleetStream({
      onData: (payload) => setStreamBuses(payload.buses),
    });
    return unsubscribe;
  }, []);

  const buses = streamBuses.length > 0 ? streamBuses : liveRes?.data ?? [];
  const featuredBus = buses[0] ?? null;
  const featuredFreshness = featuredBus ? formatMinutesAgo(featuredBus.lastPingAt) : null;
  const plans = pricingRes?.data.plans ?? [];
  const passThrough = pricingRes?.data.parentPassThrough;

  const openWorkspaceAs = async (targetRole: RoleId) => {
    const matching = demoUsers.find((u) => u.role === targetRole);
    if (matching) {
      await switchUser(matching.id);
      toast.success(`Entered workspace as ${matching.name}`);
    }
    router.push(getHomeRouteForRole(targetRole));
  };

  return (
    <div className="min-h-screen bg-white text-foreground">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="focus:outline-none">
            <BusRideLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <a href="#how-it-works" className="transition hover:text-foreground">
              How it works
            </a>
            <a href="#workspaces" className="transition hover:text-foreground">
              Workspaces
            </a>
            <a href="#pricing" className="transition hover:text-foreground">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Switch access</Link>
            </Button>
            <Button
              size="sm"
              onClick={() => void openWorkspaceAs("school_owner")}
            >
              Open Dashboard
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-[#FFFBF7] to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3.5 py-1 text-xs font-semibold text-accent-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Live school transport across Lagos &amp; Abuja
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:leading-[1.1]">
              Know where the school bus is,{" "}
              <span className="text-primary">before it reaches your gate.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Drivers broadcast straight from their phones—no vehicle hardware required. Parents get
              calm, accurate arrival alerts, while schools manage routes, boarding, and safety from
              one place.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="lg"
                onClick={() => void openWorkspaceAs("school_owner")}
              >
                School Portal
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => void openWorkspaceAs("guardian")}
              >
                <Smartphone className="h-4 w-4 text-primary" />
                Parent Live View
              </Button>
              <Link
                href="/login"
                className="px-2 text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Choose another role
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs font-medium text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-primary" />
                Zero hardware installation
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-primary" />
                Verified boarding &amp; pickup pass
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-primary" />
                Works on 3G Android phones
              </span>
            </div>
          </div>

          {/* Live Dispatch Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-border bg-white p-5 shadow-elevated">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
                    <Bus className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {featuredBus ? `${featuredBus.busLabel} · ${featuredBus.plateNumber}` : "Bus 01 · LSD-310KJA"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {featuredBus?.schoolName ?? "Lekki Heights Preparatory"}
                    </p>
                  </div>
                </div>
                <StatusPill status={featuredBus?.status ?? "on_time"} />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 rounded-2xl bg-[#FFFBF7] p-3.5">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Next stop</p>
                  <p className="mt-0.5 truncate text-xs font-bold text-foreground">
                    {featuredBus?.nextStopName ?? "Chevron Drive Stop 3"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Arrival ETA</p>
                  <p className="mt-0.5 font-mono text-sm font-extrabold text-primary">
                    {featuredBus ? `${featuredBus.etaMinutes} min` : "6 min"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Signal</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-foreground">
                    <Navigation className="h-3 w-3 text-primary" />
                    {featuredFreshness?.label ?? "Just now"}
                  </p>
                </div>
              </div>

              {/* Route Stop Timeline */}
              <div className="mt-5 space-y-3 pl-1">
                {(featuredBus?.stops ?? []).slice(0, 4).map((stop, idx) => {
                  const passed = idx === 0;
                  const current = idx === 1;
                  return (
                    <div key={stop.id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                            passed
                              ? "bg-status-ontime text-white"
                              : current
                                ? "bg-primary text-white ring-4 ring-primary/15"
                                : "border border-border bg-white text-muted-foreground"
                          }`}
                        >
                          {passed ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                        </span>
                        <div>
                          <p
                            className={`font-semibold ${
                              current ? "text-foreground" : "text-muted-foreground"
                            }`}
                          >
                            {stop.name}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {stop.scheduledTime}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5 text-xs">
                <span className="text-muted-foreground">
                  Driver:{" "}
                  <strong className="text-foreground">
                    {featuredBus?.driverName ?? "Chinedu Okafor"}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => void openWorkspaceAs("guardian")}
                  className="font-semibold text-primary hover:underline"
                >
                  Open Parent Track →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">How it works</p>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Calm mornings for parents. Full visibility for schools.
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-white p-6 transition hover:border-primary/40">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <MapPin className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-base font-bold text-foreground">
              1. Driver taps Start Trip
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              No trackers bolted into buses. The driver or attendant uses their Android phone to
              broadcast location and tick students on and off at each stop.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-white p-6 transition hover:border-primary/40">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <BellRing className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-base font-bold text-foreground">
              2. Parents see live ETA &amp; alerts
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Parents see where the bus is within two seconds, get notified when it approaches their
              stop, and authorize pickup persons with expiring QR passes.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-white p-6 transition hover:border-primary/40">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <PhoneOff className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-base font-bold text-foreground">
              3. Front desk stops fielding calls
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Transport heads watch every active bus on one screen, spot delays or silent GPS early,
              replay past trips, and export termly attendance logs.
            </p>
          </div>
        </div>
      </section>

      {/* Workspaces / Access Switcher */}
      <section id="workspaces" className="border-y border-border bg-[#FFFBF7]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Role-Based Workspaces
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Jump straight into any BusRide workspace
              </h2>
              <p className="text-sm text-muted-foreground">
                Currently signed in as{" "}
                <strong className="text-foreground">{user?.name ?? "Super Admin"}</strong> (
                <code className="font-mono text-xs text-primary">{user?.role ?? "super_admin"}</code>
                ). Switch access at any time.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/login">View all 12 role accounts</Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-white p-6 shadow-soft">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Users className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                    School Staff
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-foreground">School Dashboard</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Manage buses, routes, drivers, student rosters, live trips, and parent notices.
                </p>
              </div>
              <div className="mt-6 flex gap-2">
                <Button
                  className="flex-1"
                  onClick={() => void openWorkspaceAs("school_owner")}
                >
                  Open as Owner
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void openWorkspaceAs("school_viewer")}
                >
                  Viewer
                </Button>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-border bg-white p-6 shadow-soft">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Smartphone className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                    Parents
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-foreground">Parent App</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Mobile-first child cards, live bus map, ETA alerts, absence reports, and pickup
                  passes.
                </p>
              </div>
              <div className="mt-6">
                <Button
                  className="w-full"
                  onClick={() => void openWorkspaceAs("guardian")}
                >
                  Open as Parent
                </Button>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-border bg-white p-6 shadow-soft">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                    Platform Team
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-foreground">Platform Console</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Multi-school operations, role permissions, fleet telemetry, billing, CMS, and audit
                  logs.
                </p>
              </div>
              <div className="mt-6 flex gap-2">
                <Button
                  className="flex-1"
                  onClick={() => void openWorkspaceAs("super_admin")}
                >
                  Super Admin
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void openWorkspaceAs("ops_admin")}
                >
                  Ops
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Pricing</p>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Simple per-bus plans, or parent pass-through
          </h2>
          <p className="text-sm text-muted-foreground">
            Start with a 30-day pilot using code{" "}
            <strong className="font-mono text-primary">
              {pricingRes?.data.coupon.code ?? "WELCOME30"}
            </strong>
            .
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {plans.map((plan) => {
            const highlighted = plan.id === "growth";
            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  highlighted
                    ? "border-primary bg-white shadow-elevated ring-1 ring-primary/20"
                    : "border-border bg-white shadow-soft"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                    {highlighted && (
                      <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-white">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    {plan.busRangeLabel}
                  </p>
                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-foreground">
                      {formatCurrency(plan.pricePerBusMonth)}
                    </span>
                    <span className="text-xs text-muted-foreground">/ bus / month</span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Billed {plan.billingCycles.join(" or ")}
                  </p>
                </div>

                <Button
                  className="mt-6 w-full"
                  variant={highlighted ? "default" : "outline"}
                  asChild
                >
                  <Link href="/login">Get started</Link>
                </Button>
              </div>
            );
          })}
        </div>

        {passThrough && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-[#FFFBF7] px-6 py-4 text-sm">
            <div>
              <span className="font-bold text-foreground">Parent Pass-Through Option: </span>
              <span className="text-muted-foreground">
                {formatCurrency(passThrough.pricePerStudentMonth)}/student/month (
                {formatCurrency(passThrough.pricePerStudentTerm)} per term) with{" "}
                <strong className="text-foreground">{passThrough.schoolSharePercent}%</strong>{" "}
                retained by the school.
              </span>
            </div>
            <Clock className="h-4 w-4 text-primary" />
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:px-6">
          <BusRideLogo />
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/school/overview" className="hover:text-foreground">
              School Portal
            </Link>
            <Link href="/p/home" className="hover:text-foreground">
              Parent App
            </Link>
            <Link href="/platform/overview" className="hover:text-foreground">
              Platform Console
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/maintenance" className="hover:text-foreground">
              System status
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
