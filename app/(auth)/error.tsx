"use client";

import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/shared/error-state";

export default function AuthError({ reset }: { reset: () => void }) {
  const t = useTranslations();
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <ErrorState
          title={t("signInServiceUnavailable")}
          message={t("theApplicationCouldNotContactTheSign")}
          onRetry={reset}
        />
      </div>
    </main>
  );
}
