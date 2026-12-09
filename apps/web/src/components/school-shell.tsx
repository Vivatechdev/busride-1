"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Bus,
  CalendarCheck,
  CreditCard,
  History,
  LayoutDashboard,
  Loader2,
  Megaphone,
  Radio,
  Route,
  Settings,
  UserCheck,
  Users,
  UsersRound,
} from "lucide-react";
import type { PermissionString } from "@busride/api-client";
import { useTranslation } from "@busride/i18n";
import { AdminShell, useAuth, type NavItem } from "@busride/ui";
import { usePendingHref } from "@/components/navigation-feedback";

interface SchoolNavConfig {
  href: string;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: PermissionString;
}

const SCHOOL_NAV_ITEMS: SchoolNavConfig[] = [
  { href: "/school/overview", labelKey: "nav.school.overview", icon: LayoutDashboard, permission: "school:overview:view" },
  { href: "/school/live", labelKey: "nav.school.live", icon: Radio, permission: "school:live:view" },
  { href: "/school/buses", labelKey: "nav.school.buses", icon: Bus, permission: "buses:view" },
  { href: "/school/staff", labelKey: "nav.school.staff", icon: UserCheck, permission: "staff:view" },
  { href: "/school/routes", labelKey: "nav.school.routes", icon: Route, permission: "routes:view" },
  { href: "/school/students", labelKey: "nav.school.students", icon: UsersRound, permission: "students:view" },
  { href: "/school/trips", labelKey: "nav.school.trips", icon: History, permission: "trips:view" },
  { href: "/school/attendance", labelKey: "nav.school.attendance", icon: CalendarCheck, permission: "attendance:view" },
  { href: "/school/alerts", labelKey: "nav.school.alerts", icon: AlertTriangle, permission: "alerts:view" },
  { href: "/school/announcements", labelKey: "nav.school.announcements", icon: Megaphone, permission: "announcements:view" },
  { href: "/school/reports", labelKey: "nav.school.reports", icon: BarChart3, permission: "reports:view" },
  { href: "/school/billing", labelKey: "nav.school.billing", icon: CreditCard, permission: "school_billing:view" },
  { href: "/school/settings", labelKey: "nav.school.settings", icon: Settings, permission: "school_settings:manage" },
  { href: "/school/users", labelKey: "nav.school.users", icon: Users, permission: "school_users:manage" },
];

export function useActiveSchoolId(): string {
  const { user } = useAuth();
  return user?.schoolId ?? "sch_lagos_prep";
}

export function SchoolAdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { can } = useAuth();
  const { t } = useTranslation();
  const pendingHref = usePendingHref();

  const visibleItems: NavItem[] = SCHOOL_NAV_ITEMS.filter((item) => can(item.permission)).map(
    (item) => ({
      href: item.href,
      label: t(item.labelKey),
      icon: item.icon,
      active:
        pathname === item.href ||
        (item.href !== "/school/overview" && pathname.startsWith(`${item.href}/`)),
    }),
  );

  return (
    <AdminShell
      surfaceLabel={t("schoolOverview.surfaceLabel")}
      navItems={visibleItems}
      renderLink={(item, className, onClick, collapsed) => {
        const Icon = item.icon;
        const isPending = pendingHref === item.href;
        return (
          <Link
            href={item.href}
            className={isPending ? `${className} opacity-90 ring-1 ring-primary/40` : className}
            aria-busy={isPending || undefined}
            onClick={onClick}
            title={collapsed ? item.label : undefined}
            aria-label={collapsed ? item.label : undefined}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {isPending ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
              ) : (
                <Icon className="h-4 w-4 shrink-0" />
              )}
              {!collapsed && <span className="truncate">{item.label}</span>}
            </span>
          </Link>
        );
      }}
    >
      {children}
    </AdminShell>
  );
}
