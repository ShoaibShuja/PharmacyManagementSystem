import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { SupplierManagement } from "@/components/suppliers/supplier-management";
import { requireRole } from "@/lib/auth/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("suppliers") };
}

export default async function SuppliersPage() {
  await requireRole(["admin", "pharmacist"]);

  return <SupplierManagement />;
}
