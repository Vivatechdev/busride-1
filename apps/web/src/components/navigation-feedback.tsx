"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const NAV_START_EVENT = "busride:nav-start";

function normalizeHref(href: string): string {
  const hashIdx = href.indexOf("#");
  return hashIdx >= 0 ? href.slice(0, hashIdx) : href;
}

function isDifferentInternalHref(href?: string | null): string | null {
  if (!href || !href.startsWith("/")) return null;
  const normalized = normalizeHref(href);
  if (!normalized || typeof window === "undefined") return null;
  const current = `${window.location.pathname}${window.location.search}`;
  if (normalized === current || normalized === window.location.pathname) {
    return null;
  }
  return normalized;
}

function subscribeNavigationStart(onStart: (targetHref?: string) => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleCustom = (e: Event) => {
    const detail = (e as CustomEvent<{ href?: string }>).detail;
    if (!detail?.href) {
      onStart(undefined);
      return;
    }
    const target = isDifferentInternalHref(detail.href);
    if (target) onStart(target);
  };

  const handleDocClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    const targetEl = e.target as HTMLElement | null;
    const anchor = targetEl?.closest("a[href]") as HTMLAnchorElement | null;
    if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
    const target = isDifferentInternalHref(anchor.getAttribute("href"));
    if (target) onStart(target);
  };

  window.addEventListener(NAV_START_EVENT, handleCustom);
  document.addEventListener("click", handleDocClick, { capture: true });

  return () => {
    window.removeEventListener(NAV_START_EVENT, handleCustom);
    document.removeEventListener("click", handleDocClick, { capture: true });
  };
}

/**
 * Triggers global top route progress and nav-item spinner feedback immediately
 * before programmatic router.push navigations.
 */
export function triggerNavigationFeedback(targetHref?: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ href?: string }>(NAV_START_EVENT, {
      detail: { href: targetHref },
    }),
  );
}

/**
 * Returns the currently navigating href (if any) and automatically clears when
 * Next.js completes the route transition.
 */
export function usePendingHref(): string | null {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = subscribeNavigationStart((targetHref) => {
      if (!targetHref) return;
      setPendingHref(targetHref);
      if (safetyTimer) clearTimeout(safetyTimer);
      safetyTimer = setTimeout(() => setPendingHref(null), 7000);
    });
    return () => {
      if (safetyTimer) clearTimeout(safetyTimer);
      unsubscribe();
    };
  }, []);

  return pendingHref;
}

/**
 * Fixed top route-transition bar so any clicked Link or router.push shows immediate motion
 * instead of appearing frozen while the next route renders.
 */
export function NavigationProgressBar() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<"idle" | "active" | "finishing">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPathRef = useRef(pathname);

  useEffect(() => {
    if (lastPathRef.current !== pathname) {
      lastPathRef.current = pathname;
      setPhase((curr) => (curr === "idle" ? "idle" : "finishing"));
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setPhase("idle"), 200);
    }
  }, [pathname]);

  useEffect(() => {
    const unsubscribe = subscribeNavigationStart(() => {
      setPhase("active");
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setPhase("idle"), 8000);
    });
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      unsubscribe();
    };
  }, []);

  if (phase === "idle") return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-[100] h-[3px] overflow-hidden bg-primary/15"
    >
      <div
        className={`h-full bg-primary shadow-[0_0_8px_hsl(var(--primary)/0.65)] transition-all duration-300 ease-out ${
          phase === "finishing" ? "w-full opacity-0" : "w-4/5 animate-pulse"
        }`}
      />
    </div>
  );
}
