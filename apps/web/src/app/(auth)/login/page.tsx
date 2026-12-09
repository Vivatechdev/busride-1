"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Globe, KeyRound, Loader2, Moon, ShieldCheck, Sun } from "lucide-react";
import { SUPPORTED_LOCALES, useTranslation } from "@busride/i18n";
import {
  Badge,
  BusRideLogo,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  getHomeRouteForRole,
  toast,
  useAuth,
  useTheme,
} from "@busride/ui";
import { triggerNavigationFeedback } from "@/components/navigation-feedback";

export default function LoginPage() {
  const router = useRouter();
  const { demoUsers, switchUser, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const [phone, setPhone] = useState("+234 803 000 1234");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [loadingUserId, setLoadingUserId] = useState<string | null>(null);
  const [continuingOtp, setContinuingOtp] = useState(false);

  const handleRoleSignIn = async (userId: string) => {
    setLoadingUserId(userId);
    try {
      await switchUser(userId);
      const picked = demoUsers.find((u) => u.id === userId);
      if (picked) {
        const target = getHomeRouteForRole(picked.role);
        triggerNavigationFeedback(target);
        toast.success(picked.name);
        router.push(target);
      }
    } catch {
      setLoadingUserId(null);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center overflow-x-clip bg-background p-4">
      <div className="w-full max-w-4xl min-w-0 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="shrink-0">
            <BusRideLogo />
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1.5">
              <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <select
                aria-label={t("common.language")}
                value={i18n.language}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
                className="max-w-[96px] truncate bg-transparent text-xs font-medium text-foreground focus:outline-none sm:max-w-none"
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
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">{t("auth.backHome")}</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-5">
          {/* Phone OTP Sign In */}
          <Card className="min-w-0 md:col-span-2">
            <CardHeader>
              <CardTitle>{t("auth.signInTitle")}</CardTitle>
              <CardDescription>{t("auth.signInSubtitle")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-phone">{t("auth.phoneLabel")}</Label>
                <Input
                  id="login-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 803 000 0000"
                />
              </div>
              <Button
                className="w-full"
                loading={continuingOtp}
                disabled={loadingUserId !== null}
                onClick={() => {
                  const target = `/verify-otp?phone=${encodeURIComponent(phone)}`;
                  setContinuingOtp(true);
                  triggerNavigationFeedback(target);
                  router.push(target);
                }}
              >
                <KeyRound className="h-4 w-4" />
                {t("auth.continueOtp")}
              </Button>
            </CardContent>
          </Card>

          {/* Workspace Access Switcher */}
          <Card className="min-w-0 md:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                {t("auth.switchTitle")}
              </CardTitle>
              <CardDescription>{t("auth.switchSubtitle")}</CardDescription>
            </CardHeader>
            <CardContent className="grid max-h-[420px] gap-2.5 overflow-y-auto sm:grid-cols-2">
              {demoUsers.map((account) => {
                const isActive = user?.id === account.id || selectedUserId === account.id;
                return (
                  <button
                    key={account.id}
                    type="button"
                    disabled={loadingUserId !== null || continuingOtp}
                    onClick={() => {
                      setSelectedUserId(account.id);
                      void handleRoleSignIn(account.id);
                    }}
                    className={`flex flex-col items-start justify-between rounded-xl border p-3 text-left transition disabled:opacity-70 ${
                      isActive
                        ? "border-primary bg-primary-soft shadow-sm"
                        : "border-border bg-surface hover:border-primary/40 hover:bg-primary-soft/40"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-foreground">
                        {account.name}
                      </span>
                      {loadingUserId === account.id ? (
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary" />
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Badge variant="soft">{account.role}</Badge>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {account.surface}
                      </span>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
