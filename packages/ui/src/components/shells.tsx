"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  Bus,
  Globe,
  LogOut,
  Menu,
  Moon,
  ShieldAlert,
  Sun,
  X,
} from "lucide-react";
import { SUPPORTED_LOCALES, i18n, useTranslation } from "@busride/i18n";
import { useAuth } from "../auth/rbac";
import { cn } from "../lib/utils";
import { Badge, Button } from "./primitives";

type ThemeMode = "light" | "dark";

const ThemeContext = createContext<{
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (t: ThemeMode) => void;
}>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
});

const THEME_STORAGE_KEY = "busride_theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        setThemeState(saved);
        document.documentElement.classList.toggle("dark", saved === "dark");
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleTheme = () => setTheme(theme === "light" ? "dark" : "light");

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function BusRideLogo({
  subtitle,
  compact = false,
}: {
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <Bus className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="text-base font-extrabold tracking-tight text-foreground">
            Bus<span className="text-primary">Ride</span>
          </span>
          {subtitle && (
            <p className="text-[11px] font-medium text-muted-foreground">{subtitle}</p>
          )}
        </div>
      )}
    </div>
  );
}

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  active?: boolean;
}

export function AdminShell({
  surfaceLabel,
  navItems,
  renderLink,
  children,
}: {
  surfaceLabel: string;
  navItems: NavItem[];
  renderLink: (item: NavItem, className: string, onClick?: () => void) => React.ReactNode;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { session, user, stopImpersonation, signOut } = useAuth();
  const { t, i18n: activeI18n } = useTranslation();

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1">
          <BusRideLogo subtitle={surfaceLabel} />
          <button
            type="button"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label={surfaceLabel}>
          {navItems.map((item) => {
            const cls = cn(
              "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
              item.active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-primary-soft hover:text-foreground",
            );
            return (
              <React.Fragment key={item.href}>
                {renderLink(item, cls, () => setMobileOpen(false))}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      <div className="rounded-xl border border-border bg-surface-subtle p-3">
        <p className="truncate text-xs font-semibold text-foreground">
          {user?.name ?? "Guest"}
        </p>
        <p className="truncate text-[11px] text-muted-foreground">
          {user?.role ?? "unauthenticated"}
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full justify-start px-2 text-xs text-muted-foreground"
          onClick={signOut}
        >
          <LogOut className="h-3.5 w-3.5" />
          {t("common.signOut")}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop & tablet sidebar (>=768px) */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface md:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 bg-surface shadow-elevated">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {session?.impersonatedBy && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-status-delayed px-4 py-2 text-xs font-semibold text-white">
            <span className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" />
              Impersonating {user?.name} ({user?.role}) · Reason:{" "}
              {session.impersonatedBy.reason}
            </span>
            <button
              type="button"
              onClick={stopImpersonation}
              className="rounded-md bg-white/20 px-2.5 py-1 hover:bg-white/30"
            >
              Exit impersonation
            </button>
          </div>
        )}

        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-border p-2 text-foreground hover:bg-muted md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Badge variant="soft">{surfaceLabel}</Badge>
          </div>

          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="locale-select-admin">
              Language
            </label>
            <div className="hidden items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 sm:flex">
              <Globe className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                id="locale-select-admin"
                value={activeI18n.language}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
                className="bg-transparent text-xs font-medium text-foreground focus:outline-none"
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
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

export function ParentShell({
  schoolName = "BusRide",
  navItems,
  renderLink,
  schoolBrandHsl,
  children,
}: {
  schoolName?: string;
  navItems: NavItem[];
  renderLink: (item: NavItem, className: string) => React.ReactNode;
  schoolBrandHsl?: string;
  children: React.ReactNode;
}) {
  const { theme, toggleTheme } = useTheme();
  const { i18n: activeI18n } = useTranslation();

  return (
    <div
      data-school-brand={schoolBrandHsl ? "custom" : undefined}
      style={
        schoolBrandHsl
          ? ({ "--school-brand-hsl": schoolBrandHsl } as React.CSSProperties)
          : undefined
      }
      className="flex min-h-screen w-full flex-col bg-background text-foreground"
    >
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <BusRideLogo subtitle={schoolName} />

          {/* Desktop & tablet horizontal navigation */}
          <nav aria-label="Parent navigation" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const cls = cn(
                "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition",
                item.active
                  ? "bg-primary-soft text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              );
              return <React.Fragment key={`desk-${item.href}`}>{renderLink(item, cls)}</React.Fragment>;
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1.5">
              <Globe className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                aria-label="Language"
                value={activeI18n.language}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
                className="bg-transparent text-xs font-medium text-foreground focus:outline-none"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code} className="bg-surface text-foreground">
                    {loc.label}
                  </option>
                ))}
              </select>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="min-h-[44px] min-w-[44px]"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 md:px-6 md:py-8 md:pb-10">
        {children}
      </main>

      {/* Mobile-only bottom navigation */}
      <nav
        aria-label="Parent mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-border bg-surface/95 px-1 py-1 backdrop-blur md:hidden"
      >
        {navItems.map((item) => {
          const cls = cn(
            "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition",
            item.active
              ? "bg-primary-soft text-primary"
              : "text-muted-foreground hover:text-foreground",
          );
          return <React.Fragment key={`mob-${item.href}`}>{renderLink(item, cls)}</React.Fragment>;
        })}
      </nav>
    </div>
  );
}
