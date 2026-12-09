"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { useTranslation } from "@busride/i18n";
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
} from "@busride/ui";
import { triggerNavigationFeedback } from "@/components/navigation-feedback";

export default function VerifyOtpPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [otp, setOtp] = useState("123456");
  const [verifying, setVerifying] = useState(false);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    triggerNavigationFeedback("/p/home");
    toast.success(t("auth.verifyContinue"));
    router.push("/p/home");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <Link href="/">
            <BusRideLogo />
          </Link>
          <CardTitle className="pt-4">{t("auth.otpTitle")}</CardTitle>
          <CardDescription>{t("auth.otpSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleVerify} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="otp-code">{t("auth.otpLabel")}</Label>
              <Input
                id="otp-code"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                className="text-center font-mono text-lg tracking-[0.35em]"
              />
            </div>
            <Button type="submit" className="w-full" size="lg" loading={verifying}>
              <CheckCircle2 className="h-4 w-4" />
              {t("auth.verifyContinue")}
            </Button>
            <Button variant="ghost" className="w-full" asChild>
              <Link href="/login">{t("auth.backSignIn")}</Link>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
