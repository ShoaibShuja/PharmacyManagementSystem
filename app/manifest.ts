import type { MetadataRoute } from "next";
import { getTranslations } from "next-intl/server";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getTranslations();
  return {
    name: "Darman",
    short_name: "Darman",
    description: t("simplePharmacyInventorySalesPurchasingAndReporting"),
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#087f5b",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
