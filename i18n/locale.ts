export const locales = ["en", "fa-AF", "ps-AF"] as const;
export type AppLocale = (typeof locales)[number];
export const localeCookie = "darman-locale";

export function resolveLocale(value: string | undefined): AppLocale {
  return locales.find((locale) => locale === value) ?? "en";
}

export function getDirection(locale: string): "ltr" | "rtl" {
  return locale === "fa-AF" || locale === "ps-AF" ? "rtl" : "ltr";
}
