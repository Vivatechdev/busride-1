"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  Bus,
  Globe,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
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
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <Bus className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <span className="text-base font-extrabold tracking-tight text-foreground">
            Bus<span className="text-primary">Ride</span>
          </span>
          {subtitle && (
            <p className="truncate text-[11px] font-medium text-muted-foreground">{subtitle}</p>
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

const SIDEBAR_WIDTH_STORAGE_KEY = "busride_sidebar_width";
const SIDEBAR_COLLAPSED_STORAGE_KEY = "busride_sidebar_collapsed";
const DEFAULT_SIDEBAR_WIDTH = 256;
const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 400;
const COLLAPSED_SIDEBAR_WIDTH = 76;

export function AdminShell({
  surfaceLabel,
  navItems,
  renderLink,
  children,
}: {
  surfaceLabel: string;
  navItems: NavItem[];
  renderLink: (
    item: NavItem,
    className: string,
    onClick?: () => void,
    collapsed?: boolean,
  ) => React.ReactNode;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [resizing, setResizing] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { session, user, stopImpersonation, signOut } = useAuth();
  const { t, i18n: activeI18n } = useTranslation();

  useEffect(() => {
    try {
      const savedCollapsed = window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY);
      if (savedCollapsed === "true") setCollapsed(true);
      const savedWidth = Number(window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY));
      if (
        Number.isFinite(savedWidth) &&
        savedWidth >= MIN_SIDEBAR_WIDTH &&
        savedWidth <= MAX_SIDEBAR_WIDTH
      ) {
        setSidebarWidth(savedWidth);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistCollapsed = (next: boolean) => {
    setCollapsed(next);
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleStartResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = collapsed ? COLLAPSED_SIDEBAR_WIDTH : sidebarWidth;
    let latestWidth = startWidth;
    let latestCollapsed = collapsed;

    setResizing(true);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onMove = (moveEvent: PointerEvent) => {
      const nextRaw = startWidth + (moveEvent.clientX - startX);
      if (nextRaw < 130) {
        latestCollapsed = true;
        setCollapsed(true);
      } else {
        latestCollapsed = false;
        latestWidth = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(nextRaw)));
        setCollapsed(false);
        setSidebarWidth(latestWidth);
      }
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setResizing(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(latestCollapsed));
        if (!latestCollapsed) {
          window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(latestWidth));
        }
      } catch {
        // Ignore storage errors
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const renderSidebarBody = (isCollapsed: boolean, isMobile = false) => (
    <div
      className={cn(
        "flex h-full flex-col justify-between",
        isCollapsed ? "items-center p-2.5" : "p-4",
      )}
    >
      <div className={cn("w-full", isCollapsed ? "space-y-4" : "space-y-6")}>
        <div
          className={cn(
            "flex items-center",
            isCollapsed ? "flex-col gap-2" : "justify-between gap-2 px-1",
          )}
        >
          <BusRideLogo subtitle={surfaceLabel} compact={isCollapsed} />
          {isMobile ? (
            <button
              type="button"
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted md:hidden"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => persistCollapsed(!isCollapsed)}
              aria-label={isCollapsed ? t("common.expandSidebar") : t("common.collapseSidebar")}
              aria-expanded={!isCollapsed}
              title={isCollapsed ? t("common.expandSidebar") : t("common.collapseSidebar")}
              className="hidden rounded-lg border border-transparent p-1.5 text-muted-foreground transition hover:border-border hover:bg-muted hover:text-foreground md:inline-flex"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        <nav className="space-y-1" aria-label={surfaceLabel}>
          {navItems.map((item) => {
            const cls = cn(
              "flex items-center rounded-xl text-sm font-medium transition-all",
              isCollapsed ? "justify-center px-2 py-2.5" : "justify-between px-3 py-2.5",
              item.active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-primary-soft hover:text-foreground",
            );
            return (
              <React.Fragment key={item.href}>
                {renderLink(
                  item,
                  cls,
                  () => setMobileOpen(false),
                  isCollapsed,
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {isCollapsed ? (
        <div className="flex w-full flex-col items-center gap-2 rounded-xl border border-border bg-surface-subtle p-2">
          <div
            title={`${user?.name ?? "Guest"} (${user?.role ?? "unauthenticated"})`}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-[11px] font-bold text-primary"
          >
            {(user?.name ?? "G")
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            onClick={signOut}
            aria-label={t("common.signOut")}
            title={t("common.signOut")}
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : (
        <div className="w-full rounded-xl border border-border bg-surface-subtle p-3">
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
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-background text-foreground">
      {/* Desktop & tablet collapsible + resizable sidebar (>=768px) */}
      <aside
        style={{ width: collapsed ? COLLAPSED_SIDEBAR_WIDTH : sidebarWidth }}
        className={cn(
          "relative hidden shrink-0 border-r border-border bg-surface md:block",
          !resizing && "transition-[width] duration-200 ease-out",
        )}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarBody(collapsed, false)}
        </div>

        {/* Drag-to-resize handle on right border */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={t("common.resizeSidebar")}
          aria-valuenow={collapsed ? COLLAPSED_SIDEBAR_WIDTH : sidebarWidth}
          aria-valuemin={MIN_SIDEBAR_WIDTH}
          aria-valuemax={MAX_SIDEBAR_WIDTH}
          title={t("common.resizeSidebar")}
          onPointerDown={handleStartResize}
          onDoubleClick={() => persistCollapsed(!collapsed)}
          className="group absolute -right-1 top-0 z-20 hidden h-full w-2.5 cursor-col-resize select-none items-center justify-center md:flex"
        >
          <div
            className={cn(
              "h-full w-0.5 transition-colors",
              resizing ? "bg-primary" : "bg-transparent group-hover:bg-primary/60",
            )}
          />
        </div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 overflow-y-auto bg-surface shadow-elevated">
            {renderSidebarBody(false, true)}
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
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-border bg-surface/90 px-3 backdrop-blur md:gap-3 md:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="shrink-0 rounded-lg border border-border p-2 text-foreground hover:bg-muted md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Badge variant="soft" className="max-w-[140px] truncate sm:max-w-none">
              {surfaceLabel}
            </Badge>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <label className="sr-only" htmlFor="locale-select-admin">
              Language
            </label>
            <div className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1.5 sm:gap-1.5 sm:px-2.5">
              <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <select
                id="locale-select-admin"
                value={activeI18n.language}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
                className="max-w-[78px] truncate bg-transparent text-xs font-medium text-foreground focus:outline-none sm:max-w-none"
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

        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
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
      className="flex min-h-screen w-full flex-col overflow-x-clip bg-background text-foreground"
    >
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 md:px-6">
          <div className="min-w-0 flex-1 md:flex-none">
            <BusRideLogo subtitle={schoolName} />
          </div>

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

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1.5 sm:gap-1.5">
              <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <select
                aria-label="Language"
                value={activeI18n.language}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
                className="max-w-[82px] truncate bg-transparent text-xs font-medium text-foreground focus:outline-none sm:max-w-none"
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

      <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-5 pb-24 md:px-6 md:py-8 md:pb-10">
        {children}
      </main>

      {/* Mobile-only bottom navigation */}
      <nav
        aria-label="Parent mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-border bg-surface/95 px-1 py-1 backdrop-blur md:hidden [&>*]:min-w-0"
      >
        {navItems.map((item) => {
          const cls = cn(
            "flex min-h-[44px] w-full min-w-0 flex-col items-center justify-center gap-0.5 truncate rounded-xl px-1 py-1.5 text-[11px] font-semibold transition",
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
