import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const t = useTranslations();
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <section className="w-full max-w-lg rounded-xl border bg-card p-8 text-center">
        <p className="text-sm font-medium text-primary">{t("pageNotFound")}</p>
        <h1 className="mt-2 text-2xl font-semibold">{t("thisPageIsUnavailable")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("theAddressMayBeOutdatedReturnTo")}
        </p>
        <Button asChild className="mt-6">
          <Link href="/">{t("returnToDarman")}</Link>
        </Button>
      </section>
    </main>
  );
}
