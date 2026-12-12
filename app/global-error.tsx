"use client";

import { useEffect, useState } from "react";
import { NextIntlClientProvider } from "next-intl";
import { ErrorState } from "@/components/shared/error-state";
import { getDirection, localeCookie, resolveLocale } from "@/i18n/locale";
import "./globals.css";

const fallback = {
  darmanCouldNotFinishLoading: "Pharmacy Management System could not finish loading",
  checkYourConnectionThenTryAgainIf:
    "Check your connection, then try again. If the app was just updated, reloading will fetch the latest version.",
  tryAgain: "Try again",
};

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [copy, setCopy] = useState({ locale: "en", messages: fallback });
  useEffect(() => {
    console.error(error);
    const cookie = document.cookie.split("; ").find((value) => value.startsWith(`${localeCookie}=`));
    const locale = resolveLocale(cookie?.slice(localeCookie.length + 1));
    if (locale === "en") return;

    let active = true;
    import(`../messages/${locale}.json`).then(({ default: messages }) => {
      if (active) setCopy({ locale, messages });
    }).catch(() => {
      // The fallback also works when translation assets cannot be loaded.
    });
    return () => { active = false; };
  }, [error]);

  return (
    <html lang={copy.locale} dir={getDirection(copy.locale)}>
      <body>
        <NextIntlClientProvider locale={copy.locale} messages={copy.messages} timeZone="Asia/Kabul">
          <main className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
            <div className="w-full max-w-lg">
              <ErrorState
                title={copy.messages.darmanCouldNotFinishLoading}
                message={copy.messages.checkYourConnectionThenTryAgainIf}
                onRetry={reset}
              />
            </div>
          </main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
