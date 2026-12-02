"use client";

import { ErrorState } from "@busride/ui";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <ErrorState
          title="Unexpected application error (500)"
          description="Something failed while rendering this screen. You can retry safely."
          onRetry={reset}
        />
      </div>
    </div>
  );
}
