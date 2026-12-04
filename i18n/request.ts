import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { localeCookie, resolveLocale } from "./locale";

const date = { calendar: "gregory", year: "numeric", month: "short", day: "numeric" } as const;
const time = { hour: "numeric", minute: "2-digit" } as const;

export default getRequestConfig(async () => {
  const locale = resolveLocale((await cookies()).get(localeCookie)?.value);
  const numberingSystem = locale === "en" ? "latn" : "arabext";

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
    timeZone: "Asia/Kabul",
    formats: {
      dateTime: {
        date,
        dateOnly: { ...date, timeZone: "UTC" },
        dateTime: { ...date, ...time },
        shortDateTime: { ...date, year: undefined, ...time },
      },
      number: {
        count: { numberingSystem },
        amount: { numberingSystem, minimumFractionDigits: 2, maximumFractionDigits: 2 },
      },
    },
  };
});
