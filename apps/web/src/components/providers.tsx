"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { appEnv } from "@busride/api-client";
import { I18nextProvider, LOCALE_STORAGE_KEY, i18n } from "@busride/i18n";
import {
  AuthProvider,
  DevPanel,
  ThemeProvider,
  Toaster,
  getHomeRouteForRole,
} from "@busride/ui";
import type { RoleId } from "@busride/api-client";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [mocksReady, setMocksReady] = useState(!appEnv.useMocks);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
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
            {children}
            <Toaster />
            <DevPanel
              onRoleNavigate={(role) => {
                router.push(getHomeRouteForRole(role as RoleId));
              }}
            />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
