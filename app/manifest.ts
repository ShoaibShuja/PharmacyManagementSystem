import type { MetadataRoute } from "next";
import { getTranslations } from "next-intl/server";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getTranslations();
  return {
    name: "Pharmacy Management System",
    short_name: "Pharmacy Management System",
    description: t("simplePharmacyInventorySalesPurchasingAndReporting"),
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#087f5b",
  };
}
