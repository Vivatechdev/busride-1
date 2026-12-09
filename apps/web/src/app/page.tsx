"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BellRing,
  Bus,
  Check,
  Clock,
  Globe,
  MapPin,
  Menu,
  Moon,
  Navigation,
  PhoneOff,
  Smartphone,
  Sun,
  Users,
  X,
} from "lucide-react";
import {
  useLiveBuses,
  usePricing,
  type RoleId,
} from "@busride/api-client";
import {
  SUPPORTED_LOCALES,
  formatCurrency,
  formatRelativePing,
  useTranslation,
} from "@busride/i18n";
import {
  BusRideLogo,
  Button,
  StatusPill,
  getHomeRouteForRole,
  toast,
  useAuth,
  useTheme,
} from "@busride/ui";
import { triggerNavigationFeedback } from "@/components/navigation-feedback";

export default function HomePage() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openingRole, setOpeningRole] = useState<RoleId | null>(null);
  const { demoUsers, switchUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { data: liveRes } = useLiveBuses();
  const { data: pricingRes } = usePricing();
  const { t, i18n } = useTranslation();

  const buses = liveRes?.data ?? [];
  const featuredBus = buses[0] ?? null;
  const featuredFreshness = featuredBus ? formatRelativePing(featuredBus.lastPingAt, t) : null;
  const plans = pricingRes?.data.plans ?? [];
  const passThrough = pricingRes?.data.parentPassThrough;

  const openWorkspaceAs = async (targetRole: RoleId) => {
    setOpeningRole(targetRole);
    const targetRoute = getHomeRouteForRole(targetRole);
    triggerNavigationFeedback(targetRoute);
    try {
      const matching = demoUsers.find((u) => u.role === targetRole);
      if (matching) {
        await switchUser(matching.id);
        toast.success(matching.name);
      }
      router.push(targetRoute);
    } catch {
      setOpeningRole(null);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground transition-colors">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          <Link href="/" className="shrink-0 focus:outline-none">
            <BusRideLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <a href="#how-it-works" className="transition hover:text-foreground">
              {t("home.nav.howItWorks")}
            </a>
            <a href="#workspaces" className="transition hover:text-foreground">
              {t("home.nav.workspaces")}
            </a>
            <a href="#pricing" className="transition hover:text-foreground">
              {t("home.nav.pricing")}
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1.5">
              <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <select
                aria-label={t("common.language")}
                value={i18n.language}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
                className="max-w-[88px] truncate bg-transparent text-xs font-medium text-foreground focus:outline-none sm:max-w-none"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code} className="bg-surface text-foreground">
                    {loc.label}
                  </option>
                ))}
              </select>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>

            <Button variant="ghost" size="sm" className="hidden md:inline-flex" asChild>
              <Link href="/login">{t("common.switchAccess")}</Link>
            </Button>
            <Button
              size="sm"
              className="hidden md:inline-flex"
              loading={openingRole === "school_owner"}
              disabled={openingRole !== null}
              onClick={() => void openWorkspaceAs("school_owner")}
            >
              {t("common.openDashboard")}
            </Button>

            <Button
              variant="outline"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-border bg-surface px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-2 text-sm font-medium text-foreground">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-2 hover:bg-muted"
              >
                {t("home.nav.howItWorks")}
              </a>
              <a
                href="#workspaces"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-2 hover:bg-muted"
              >
                {t("home.nav.workspaces")}
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-2 hover:bg-muted"
              >
                {t("home.nav.pricing")}
              </a>
            </nav>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
              <Button variant="outline" size="sm" asChild>
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  {t("common.switchAccess")}
                </Link>
              </Button>
              <Button
                size="sm"
                loading={openingRole === "school_owner"}
                disabled={openingRole !== null}
                onClick={() => {
                  setMobileMenuOpen(false);
                  void openWorkspaceAs("school_owner");
                }}
              >
                {t("common.openDashboard")}
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-surface-subtle to-background">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:py-24">
          <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-7">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3.5 py-1 text-xs font-semibold text-accent-foreground">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <span className="truncate">{t("home.hero.badge")}</span>
            </div>

            <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-foreground sm:text-5xl lg:leading-[1.1]">
              {t("home.hero.titlePrefix")}{" "}
              <span className="text-primary">{t("home.hero.titleHighlight")}</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-lg">
              {t("home.hero.subtitle")}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1 sm:gap-3">
              <Button
                size="lg"
                loading={openingRole === "school_owner"}
                disabled={openingRole !== null}
                onClick={() => void openWorkspaceAs("school_owner")}
              >
                {t("home.hero.ctaSchool")}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                loading={openingRole === "guardian"}
                disabled={openingRole !== null}
                onClick={() => void openWorkspaceAs("guardian")}
              >
                <Smartphone className="h-4 w-4 text-primary" />
                {t("home.hero.ctaParent")}
              </Button>
              <Link
                href="/login"
                className="px-2 py-1 text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {t("home.hero.ctaRole")}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-primary" />
                {t("home.hero.bulletHardware")}
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-primary" />
                {t("home.hero.bulletBoarding")}
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-primary" />
                {t("home.hero.bulletLowData")}
              </span>
            </div>
          </div>

          {/* Live Dispatch Card */}
          <div className="min-w-0 lg:col-span-5">
            <div className="rounded-3xl border border-border bg-surface p-4 shadow-elevated sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                    <Bus className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">
                      {featuredBus
                        ? `${featuredBus.busLabel} · ${featuredBus.plateNumber}`
                        : "Bus 01 · LSD-310KJA"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {featuredBus?.schoolName ?? "Lekki Heights Preparatory"}
                    </p>
                  </div>
                </div>
                <StatusPill status={featuredBus?.status ?? "on_time"} />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-surface-subtle p-3 sm:gap-3 sm:p-3.5 [&>*]:min-w-0">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {t("home.dispatch.nextStop")}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-bold text-foreground">
                    {featuredBus?.nextStopName ?? "Chevron Drive Stop 3"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {t("home.dispatch.arrivalEta")}
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-extrabold text-primary">
                    {featuredBus ? `${featuredBus.etaMinutes} min` : "6 min"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {t("home.dispatch.signal")}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-foreground">
                    <Navigation className="h-3 w-3 text-primary" />
                    {featuredFreshness?.label ?? t("common.justNow")}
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
                                ? "bg-primary text-primary-foreground ring-4 ring-primary/15"
                                : "border border-border bg-surface text-muted-foreground"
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

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5 text-xs">
                <span className="text-muted-foreground">
                  {t("home.dispatch.driver")}:{" "}
                  <strong className="text-foreground">
                    {featuredBus?.driverName ?? "Chinedu Okafor"}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => void openWorkspaceAs("guardian")}
                  className="font-semibold text-primary hover:underline"
                >
                  {t("home.dispatch.openParentTrack")}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            {t("home.how.eyebrow")}
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t("home.how.heading")}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-6 transition hover:border-primary/40">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <MapPin className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-base font-bold text-foreground">
              {t("home.how.step1Title")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {t("home.how.step1Body")}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6 transition hover:border-primary/40">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <BellRing className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-base font-bold text-foreground">
              {t("home.how.step2Title")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {t("home.how.step2Body")}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6 transition hover:border-primary/40">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <PhoneOff className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-base font-bold text-foreground">
              {t("home.how.step3Title")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {t("home.how.step3Body")}
            </p>
          </div>
        </div>
      </section>

      {/* Customer Portals */}
      <section id="workspaces" className="border-y border-border bg-surface-subtle">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                {t("home.portals.eyebrow")}
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {t("home.portals.heading")}
              </h2>
              <p className="text-sm text-muted-foreground">{t("home.portals.subtitle")}</p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/login">{t("home.portals.signInBtn")}</Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-7 shadow-soft">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Users className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-accent-foreground">
                    {t("home.portals.schoolBadge")}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold text-foreground">
                  {t("home.portals.schoolTitle")}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t("home.portals.schoolBody")}
                </p>
              </div>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <Button
                  className="flex-1"
                  loading={openingRole === "school_owner"}
                  disabled={openingRole !== null}
                  onClick={() => void openWorkspaceAs("school_owner")}
                >
                  {t("home.portals.schoolOpen")}
                </Button>
                <Button
                  variant="outline"
                  loading={openingRole === "school_viewer"}
                  disabled={openingRole !== null}
                  onClick={() => void openWorkspaceAs("school_viewer")}
                >
                  {t("home.portals.schoolViewer")}
                </Button>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-7 shadow-soft">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Smartphone className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-accent-foreground">
                    {t("home.portals.parentBadge")}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold text-foreground">
                  {t("home.portals.parentTitle")}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t("home.portals.parentBody")}
                </p>
              </div>
              <div className="mt-7">
                <Button
                  className="w-full"
                  loading={openingRole === "guardian"}
                  disabled={openingRole !== null}
                  onClick={() => void openWorkspaceAs("guardian")}
                >
                  {t("home.portals.parentOpen")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            {t("home.pricing.eyebrow")}
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t("home.pricing.heading")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("home.pricing.pilotPrefix")}{" "}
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
                    ? "border-primary bg-surface shadow-elevated ring-1 ring-primary/20"
                    : "border-border bg-surface shadow-soft"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                    {highlighted && (
                      <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground">
                        {t("home.pricing.popular")}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    {plan.busRangeLabel}
                  </p>
                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-foreground">
                      {formatCurrency(plan.pricePerBusMonth, undefined, i18n.language)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {t("home.pricing.perBusMonth")}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {t("home.pricing.billed", { cycles: plan.billingCycles.join(" / ") })}
                  </p>
                </div>

                <Button
                  className="mt-6 w-full"
                  variant={highlighted ? "default" : "outline"}
                  asChild
                >
                  <Link href="/login">{t("home.pricing.getStarted")}</Link>
                </Button>
              </div>
            );
          })}
        </div>

        {passThrough && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface-subtle px-6 py-4 text-sm">
            <div>
              <span className="font-bold text-foreground">
                {t("home.pricing.passThroughTitle")}{" "}
              </span>
              <span className="text-muted-foreground">
                {t("home.pricing.passThroughBody", {
                  monthly: formatCurrency(passThrough.pricePerStudentMonth, undefined, i18n.language),
                  termly: formatCurrency(passThrough.pricePerStudentTerm, undefined, i18n.language),
                  share: passThrough.schoolSharePercent,
                })}
              </span>
            </div>
            <Clock className="h-4 w-4 text-primary" />
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:px-6">
          <BusRideLogo />
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/school/overview" className="hover:text-foreground">
              {t("home.footer.schoolPortal")}
            </Link>
            <Link href="/p/home" className="hover:text-foreground">
              {t("home.footer.parentApp")}
            </Link>
            <Link href="/login" className="hover:text-foreground">
              {t("home.footer.signIn")}
            </Link>
            <Link href="/maintenance" className="hover:text-foreground">
              {t("home.footer.systemStatus")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
