"use client";

import { useTranslation } from "@busride/i18n";
import { ErrorState } from "@busride/ui";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <ErrorState
          title={t("states.unexpectedErrorTitle")}
          description={t("states.unexpectedErrorBody")}
          onRetry={reset}
        />
      </div>
    </div>
  );
}
