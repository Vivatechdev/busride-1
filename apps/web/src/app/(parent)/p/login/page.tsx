"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Globe, KeyRound, Moon, Smartphone, Sun } from "lucide-react";
import { SUPPORTED_LOCALES, useTranslation } from "@busride/i18n";
import {
  BusRideLogo,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  toast,
  useAuth,
  useTheme,
} from "@busride/ui/parent-ui";
import { triggerNavigationFeedback } from "@/components/navigation-feedback";

export default function ParentOtpLoginPage() {
  const router = useRouter();
  const { switchUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  const [phone, setPhone] = useState("+234 803 000 1000");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [submittingMode, setSubmittingMode] = useState<"verify" | "demo" | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.trim().length < 7) {
      toast.error(t("parentLogin.errPhone"));
      return;
    }
    setStep("otp");
    setCooldown(45);
    toast.success(t("parentLogin.toastSent", { phone: phone.trim() }));
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length < 6) {
      toast.error(t("parentLogin.errOtp"));
      return;
    }
    setSubmittingMode("verify");
    triggerNavigationFeedback("/p/home");
    try {
      await switchUser("usr_guardian_1");
      router.push("/p/home");
    } catch {
      setSubmittingMode(null);
    }
  };

  const handleDemoSignIn = async () => {
    setSubmittingMode("demo");
    triggerNavigationFeedback("/p/home");
    try {
      await switchUser("usr_guardian_1");
      router.push("/p/home");
    } catch {
      setSubmittingMode(null);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col justify-between overflow-x-clip bg-background p-4">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 py-2">
        <Link href="/" className="shrink-0">
          <BusRideLogo />
        </Link>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1.5">
            <Globe className="h-3.5 w-3.5 text-muted-foreground" />
            <select
              aria-label={t("common.language")}
              value={i18n.language}
              onChange={(e) => void i18n.changeLanguage(e.target.value)}
              className="max-w-[82px] truncate bg-transparent text-xs font-medium text-foreground focus:outline-none"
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
            className="min-h-[44px] min-w-[44px]"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      <main className="mx-auto my-auto w-full max-w-md py-6">
        <Card className="shadow-elevated">
          <CardHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Smartphone className="h-5 w-5" />
            </div>
            <CardTitle className="text-xl">{t("parentLogin.title")}</CardTitle>
            <CardDescription>{t("parentLogin.subtitle")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {step === "phone" ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="p-phone">{t("parentLogin.phoneLabel")}</Label>
                  <Input
                    id="p-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="min-h-[44px]"
                    required
                  />
                </div>
                <Button type="submit" className="min-h-[44px] w-full">
                  <KeyRound className="h-4 w-4" />
                  {t("parentLogin.sendOtp")}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerify} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="p-otp">{t("parentLogin.otpLabel")}</Label>
                  <Input
                    id="p-otp"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="min-h-[44px] text-center font-mono text-lg tracking-[0.4em]"
                    required
                  />
                  <p className="text-xs text-muted-foreground">{t("parentLogin.otpHint")}</p>
                </div>

                <Button
                  type="submit"
                  className="min-h-[44px] w-full"
                  loading={submittingMode === "verify"}
                  disabled={submittingMode !== null}
                >
                  {t("parentLogin.verifyBtn")}
                </Button>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    disabled={cooldown > 0}
                    onClick={() => {
                      setCooldown(45);
                      toast.success(t("parentLogin.toastSent", { phone: phone.trim() }));
                    }}
                    className="min-h-[44px] font-semibold text-primary disabled:text-muted-foreground"
                  >
                    {cooldown > 0
                      ? t("parentLogin.resendIn", { seconds: cooldown })
                      : t("parentLogin.resendBtn")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep("phone")}
                    className="min-h-[44px] font-medium text-muted-foreground hover:text-foreground"
                  >
                    {t("parentLogin.changePhone")}
                  </button>
                </div>
              </form>
            )}

            <div className="border-t border-border pt-4">
              <Button
                type="button"
                variant="soft"
                className="min-h-[44px] w-full"
                loading={submittingMode === "demo"}
                disabled={submittingMode !== null}
                onClick={() => void handleDemoSignIn()}
              >
                {t("parentLogin.demoQuickBtn")}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="mt-4 text-center">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("auth.backHome")}
          </Link>
        </div>
      </main>
    </div>
  );
}
