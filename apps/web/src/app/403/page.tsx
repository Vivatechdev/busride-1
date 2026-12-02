"use client";

import Link from "next/link";
import { useTranslation } from "@busride/i18n";
import { Button, NoPermissionState } from "@busride/ui";

export default function ForbiddenPage() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-4">
      <div className="w-full max-w-md">
        <NoPermissionState />
      </div>
      <Button variant="outline" asChild>
        <Link href="/">{t("common.backHome")}</Link>
      </Button>
    </div>
  );
}
