import { useTranslations } from "next-intl";
import { LoaderCircle } from "lucide-react";

export default function AuthLoading() {
  const t = useTranslations();
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <LoaderCircle className="size-5 animate-spin" />
        {t("checkingYourSession")}
      </div>
    </main>
  );
}
