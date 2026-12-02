"use client";

import Link from "next/link";
import { useTranslation } from "@busride/i18n";
import { Button, Card } from "@busride/ui";

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md space-y-4 p-8 text-center">
        <p className="font-mono text-4xl font-extrabold text-primary">404</p>
        <h1 className="text-xl font-bold text-foreground">{t("states.notFoundTitle")}</h1>
        <p className="text-sm text-muted-foreground">{t("states.notFoundBody")}</p>
        <Button asChild>
          <Link href="/">{t("common.backHome")}</Link>
        </Button>
      </Card>
    </div>
  );
}
