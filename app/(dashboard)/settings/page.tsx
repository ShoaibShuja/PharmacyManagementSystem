import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { SettingsManagement } from "@/components/settings/settings-management";
import { requireRole } from "@/lib/auth/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("settings") };
}

export default async function SettingsPage() {
  const { profile } = await requireRole(["admin", "pharmacist"]);
  return <SettingsManagement role={profile.role} currentUserId={profile.id} />;
}
