"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider, keepPreviousData } from "@tanstack/react-query";
import { appEnv, type RoleId } from "@busride/api-client";
import { I18nextProvider, LOCALE_STORAGE_KEY, i18n } from "@busride/i18n";
import {
  AuthProvider,
  ThemeProvider,
  Toaster,
  getHomeRouteForRole,
} from "@busride/ui/parent-ui";
import { NavigationProgressBar, triggerNavigationFeedback } from "@/components/navigation-feedback";

const DevPanel = dynamic(
  () => import("@busride/ui/dev-panel").then((mod) => mod.DevPanel),
  { ssr: false },
);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hasParentBottomNav = Boolean(
    pathname?.startsWith("/p/") &&
      !pathname.startsWith("/p/login") &&
      !pathname.startsWith("/p/t/"),
  );
  const [mocksReady, setMocksReady] = useState(!appEnv.useMocks);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            gcTime: 15 * 60_000,
            placeholderData: keepPreviousData,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  useEffect(() => {
    try {
      const savedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (savedLocale && savedLocale !== i18n.language) {
        void i18n.changeLanguage(savedLocale);
      }
    } catch {
      // Ignore storage restrictions
    }

    if (!appEnv.useMocks) {
      if ("serviceWorker" in navigator) {
        void navigator.serviceWorker.register("/sw-parent.js").catch(() => {});
      }
      setMocksReady(true);
      return;
    }

    let active = true;
    (async () => {
      try {
        const { startBrowserMocks } = await import("@busride/mocks/browser");
        await startBrowserMocks();
      } catch (err) {
        console.error("Failed to initialize MSW browser worker:", err);
      } finally {
        if (active) setMocksReady(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  if (!mocksReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-foreground">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-primary/20 border-t-primary" />
        <p className="text-sm font-semibold tracking-tight text-foreground">
          Bus<span className="text-primary">Ride</span>
        </p>
      </div>
    );
  }

  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <NavigationProgressBar />
            {children}
            <Toaster />
            <DevPanel
              className={
                hasParentBottomNav
                  ? "bottom-[4.5rem] right-3 md:bottom-4 md:right-4"
                  : undefined
              }
              onRoleNavigate={(role) => {
                const target = getHomeRouteForRole(role as RoleId);
                triggerNavigationFeedback(target);
                router.push(target);
              }}
            />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
