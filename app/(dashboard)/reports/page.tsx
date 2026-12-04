import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { ReportsPage as ReportsView } from "@/components/reports/reports-page";
import { requireRole } from "@/lib/auth/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("reports") };
}

export default async function ReportsPage() {
  await requireRole(["admin", "pharmacist"]);

  return <ReportsView />;
}
