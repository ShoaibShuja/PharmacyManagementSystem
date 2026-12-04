"use client";

import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/shared/error-state";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations();
  return (
    <ErrorState
      message={t("thePageCouldNotBeLoadedPlease")}
      onRetry={reset}
    />
  );
}
