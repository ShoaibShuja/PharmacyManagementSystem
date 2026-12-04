import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { requireAuth } from "@/lib/auth/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("dashboard") };
}

export default async function DashboardPage() {
  const { profile } = await requireAuth();

  return <DashboardView role={profile.role} />;
}
