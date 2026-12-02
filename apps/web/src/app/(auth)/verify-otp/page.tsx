"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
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

export default function VerifyOtpPage() {
  const router = useRouter();
  const [otp, setOtp] = useState("123456");

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Verification complete.");
    router.push("/p/home");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <Link href="/">
            <BusRideLogo />
          </Link>
          <CardTitle className="pt-4">Enter verification code</CardTitle>
          <CardDescription>
            Enter the 6-digit code sent to your phone to access your BusRide workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleVerify} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="otp-code">One-time code</Label>
              <Input
                id="otp-code"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                className="text-center font-mono text-lg tracking-[0.35em]"
              />
            </div>
            <Button type="submit" className="w-full" size="lg">
              <CheckCircle2 className="h-4 w-4" />
              Verify &amp; continue
            </Button>
            <Button variant="ghost" className="w-full" asChild>
              <Link href="/login">Back to sign in</Link>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
