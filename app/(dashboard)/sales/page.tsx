import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { PosPage } from "@/components/sales/pos-page";
import { requireRole } from "@/lib/auth/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("salesPos") };
}

export default async function SalesPage() {
  const { profile } = await requireRole(["admin", "pharmacist", "cashier"]);

  return <PosPage role={profile.role} />;
}
