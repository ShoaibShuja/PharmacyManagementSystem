"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Languages } from "lucide-react";
import { localeCookie, resolveLocale } from "@/i18n/locale";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function LanguageSelect() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={locale}
      disabled={pending}
      onValueChange={(value) => {
        const selected = resolveLocale(value);
        const secure = location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${localeCookie}=${selected}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
        startTransition(() => router.refresh());
      }}
    >
      <SelectTrigger
        aria-label={t("language")}
        className="h-9 w-auto gap-2 border-border/80 px-3 font-medium shadow-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Languages aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" className="min-w-36">
        <SelectItem value="en" lang="en">English</SelectItem>
        <SelectItem value="fa-AF" lang="fa-AF">فارسی</SelectItem>
        <SelectItem value="ps-AF" lang="ps-AF">پښتو</SelectItem>
      </SelectContent>
    </Select>
  );
}
