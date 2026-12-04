"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { localeCookie, resolveLocale } from "@/i18n/locale";

export function LanguageSelect() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <select
      aria-label={t("language")}
      dir="auto"
      className="h-9 max-w-28 rounded-md border bg-background px-2 text-sm"
      value={locale}
      disabled={pending}
      onChange={(event) => {
        const selected = resolveLocale(event.target.value);
        const secure = location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${localeCookie}=${selected}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
        startTransition(() => router.refresh());
      }}
    >
      <option value="en" lang="en">English</option>
      <option value="fa-AF" lang="fa-AF">فارسی</option>
      <option value="ps-AF" lang="ps-AF">پښتو</option>
    </select>
  );
}
