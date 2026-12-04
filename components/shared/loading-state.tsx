import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingState() {
  const t = useTranslations();
  return (
    <div className="space-y-4" aria-label={t("loadingContent")}>
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
