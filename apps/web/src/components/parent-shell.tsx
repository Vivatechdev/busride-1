"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Download,
  Home,
  Loader2,
  MapPin,
  Settings,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { useParentChildren } from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import { Button, ParentShell, useAuth, type NavItem } from "@busride/ui/parent-ui";
import { usePendingHref } from "@/components/navigation-feedback";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function hexToHslTriplet(hex?: string): string | undefined {
  if (!hex || !hex.startsWith("#")) return undefined;
  const clean = hex.slice(1);
  if (clean.length !== 6) return undefined;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if ([r, g, b].some(Number.isNaN)) return undefined;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function usePwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const triggerInstall = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return res.outcome === "accepted";
  };

  return {
    canInstall: Boolean(deferredPrompt) && !dismissed,
    dismissInstall: () => setDismissed(true),
    triggerInstall,
  };
}

export function ParentAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useTranslation();
  const pendingHref = usePendingHref();
  const { data: childrenRes } = useParentChildren(user?.id === "usr_guardian_1" ? "grd_001" : "grd_001");
  const [isOffline, setIsOffline] = useState(false);
  const { canInstall, triggerInstall, dismissInstall } = usePwaInstallPrompt();

  useEffect(() => {
    const syncOnline = () => setIsOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  const firstChild = childrenRes?.data?.[0];
  const primaryChildId = firstChild?.student.id ?? "stu_001";
  const schoolName = firstChild?.school.name ?? "Lekki Heights Preparatory";
  const brandHsl = hexToHslTriplet(firstChild?.school.primaryColor);

  const navItems: NavItem[] = [
    {
      href: "/p/home",
      label: t("nav.parent.home"),
      icon: Home,
      active: pathname === "/p/home",
    },
    {
      href: `/p/track/${primaryChildId}`,
      label: t("nav.parent.track"),
      icon: MapPin,
      active: pathname.startsWith("/p/track"),
    },
    {
      href: "/p/pickup",
      label: t("nav.parent.pickup"),
      icon: ShieldCheck,
      active: pathname.startsWith("/p/pickup") || pathname.startsWith("/p/pass"),
    },
    {
      href: "/p/alerts",
      label: t("nav.parent.alerts"),
      icon: Bell,
      active: pathname.startsWith("/p/alerts"),
    },
    {
      href: "/p/settings",
      label: t("nav.parent.settings"),
      icon: Settings,
      active:
        pathname.startsWith("/p/settings") ||
        pathname.startsWith("/p/history") ||
        pathname.startsWith("/p/absence") ||
        pathname.startsWith("/p/announcements"),
    },
  ];

  return (
    <ParentShell
      schoolName={schoolName}
      schoolBrandHsl={brandHsl}
      navItems={navItems}
      renderLink={(item, className) => {
        const Icon = item.icon;
        const isPending = pendingHref === item.href;
        return (
          <Link
            href={item.href}
            aria-busy={isPending || undefined}
            className={isPending ? `${className} bg-primary-soft/60 text-primary` : className}
          >
            {isPending ? (
              <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" />
            ) : (
              <Icon className="h-5 w-5 shrink-0" />
            )}
            <span className="truncate">{item.label}</span>
          </Link>
        );
      }}
    >
      <div className="space-y-4">
        {isOffline && (
          <div className="flex items-center gap-2 rounded-xl border border-status-delayed/40 bg-status-delayed-bg px-3.5 py-2.5 text-xs font-semibold text-status-delayed">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>{t("pwa.offlineBanner")}</span>
          </div>
        )}

        {canInstall && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/25 bg-primary-soft px-4 py-3 text-xs">
            <div>
              <p className="font-bold text-foreground">{t("pwa.installTitle")}</p>
              <p className="text-muted-foreground">{t("pwa.installBody")}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" className="min-h-[44px]" onClick={() => void triggerInstall()}>
                <Download className="h-3.5 w-3.5" />
                {t("pwa.installBtn")}
              </Button>
              <Button size="sm" variant="ghost" className="min-h-[44px]" onClick={dismissInstall}>
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        )}

        {children}
      </div>
    </ParentShell>
  );
}
