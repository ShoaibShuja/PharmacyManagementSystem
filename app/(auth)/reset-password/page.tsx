import { useTranslations } from "next-intl";
import { RecoveryForm } from "@/components/auth/recovery-form";
import { Card, CardContent } from "@/components/ui/card";

export default function Page() {
  const t = useTranslations();
  return <main className="flex min-h-screen items-center justify-center p-4"><Card className="w-full max-w-md"><CardContent className="p-6 sm:p-8">
    <div className="flex items-center gap-3"><div><h1 className="text-xl font-semibold">{t("setANewPassword")}</h1><p className="text-sm text-muted-foreground">{t("chooseANewPasswordForYourAccount")}</p></div></div>
    <RecoveryForm reset />
  </CardContent></Card></main>;
}
