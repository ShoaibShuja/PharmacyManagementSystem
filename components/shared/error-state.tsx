import { useTranslations } from "next-intl";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

type ErrorStateProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
};

export function ErrorState({
  title,
  message,
  onRetry,
}: ErrorStateProps) {
  const t = useTranslations();
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border bg-card p-8 text-center">
      <CircleAlert className="size-8 text-destructive" aria-hidden="true" />
      <h2 className="mt-4 font-semibold">{title ?? t("somethingWentWrong")}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
      {onRetry ? (
        <Button className="mt-5" variant="outline" onClick={onRetry}>
          {t("tryAgain")}
        </Button>
      ) : null}
    </div>
  );
}
