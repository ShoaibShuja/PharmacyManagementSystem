import { getTranslations } from "next-intl/server";
import { RecoveryForm } from "@/components/auth/recovery-form";
import { BrandMark } from "@/components/layout/brand-mark";
import { Card, CardContent } from "@/components/ui/card";

export default async function Page({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const t = await getTranslations();
  const { expired } = await searchParams;
  return <main className="flex min-h-screen items-center justify-center p-4"><Card className="w-full max-w-md"><CardContent className="p-6 sm:p-8">
    <div className="flex items-center gap-3"><BrandMark className="size-12" priority /><div><h1 className="text-xl font-semibold">{t("forgotPassword")}</h1><p className="text-sm text-muted-foreground">{t("enterYourEmailAddressToReceiveA")}</p></div></div>
    {expired && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{t("thisRecoveryLinkIsInvalidOrExpired")}</p>}
    <RecoveryForm />
  </CardContent></Card></main>;
}
