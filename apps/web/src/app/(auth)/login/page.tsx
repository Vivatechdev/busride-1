"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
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
} from "@busride/ui";

export default function LoginPage() {
  const router = useRouter();
  const { demoUsers, switchUser, user } = useAuth();
  const [phone, setPhone] = useState("+234 803 000 1234");
  const [selectedUserId, setSelectedUserId] = useState("");

  const handleRoleSignIn = async (userId: string) => {
    await switchUser(userId);
    const picked = demoUsers.find((u) => u.id === userId);
    if (picked) {
      toast.success(`Signed in as ${picked.name}`);
      router.push(getHomeRouteForRole(picked.role));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <BusRideLogo />
          </Link>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">Back to home</Link>
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-5">
          {/* Phone OTP Sign In */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Sign in with phone</CardTitle>
              <CardDescription>
                Enter your registered school or parent phone number to receive a 6-digit code.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-phone">Phone number</Label>
                <Input
                  id="login-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 803 000 0000"
                />
              </div>
              <Button
                className="w-full"
                onClick={() => router.push(`/verify-otp?phone=${encodeURIComponent(phone)}`)}
              >
                <KeyRound className="h-4 w-4" />
                Continue with OTP
              </Button>
            </CardContent>
          </Card>

          {/* Workspace Access Switcher */}
          <Card className="md:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Switch Workspace Access
              </CardTitle>
              <CardDescription>
                Select an account to open BusRide with that role&apos;s permissions.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid max-h-[420px] gap-2.5 overflow-y-auto sm:grid-cols-2">
              {demoUsers.map((account) => {
                const isActive = user?.id === account.id || selectedUserId === account.id;
                return (
                  <button
                    key={account.id}
                    type="button"
                    onClick={() => {
                      setSelectedUserId(account.id);
                      void handleRoleSignIn(account.id);
                    }}
                    className={`flex flex-col items-start justify-between rounded-xl border p-3 text-left transition ${
                      isActive
                        ? "border-primary bg-primary-soft shadow-sm"
                        : "border-border bg-surface hover:border-primary/40 hover:bg-primary-soft/40"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-foreground">
                        {account.name}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary" />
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
