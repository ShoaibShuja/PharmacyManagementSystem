import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { PurchaseManagement } from "@/components/purchases/purchase-management";
import { requireRole } from "@/lib/auth/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("purchaseOrders") };
}

export default async function PurchasesPage() {
  await requireRole(["admin", "pharmacist"]);

  return <PurchaseManagement />;
}
