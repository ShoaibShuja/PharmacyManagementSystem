import { useMemo } from "react";
import { useFormatter, useLocale } from "next-intl";

type DateFormat = "date" | "dateOnly" | "dateTime" | "shortDateTime";
const numericDate = {
  calendar: "gregory",
  numberingSystem: "arabext",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
} as const;
const kabulDate = new Intl.DateTimeFormat("en-GB", { ...numericDate, timeZone: "Asia/Kabul" });
const utcDate = new Intl.DateTimeFormat("en-GB", { ...numericDate, timeZone: "UTC" });
const kabulTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kabul",
  numberingSystem: "arabext",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function formatPashtoDate(value: Date, format: DateFormat) {
  // Some browsers do not ship Pashto Intl data. Use the Gregorian numeric order explicitly.
  const parts = (format === "dateOnly" ? utcDate : kabulDate).formatToParts(value);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  const monthDay = `${get("month")}-${get("day")}`;
  const day = format === "shortDateTime" ? monthDay : `${get("year")}-${monthDay}`;
  const dateTime = format === "dateTime" || format === "shortDateTime"
    ? `${day} ${kabulTime.format(value)}`
    : day;
  return `\u2066${dateTime}\u2069`;
}

export function useDisplayFormatter() {
  const format = useFormatter();
  const locale = useLocale();
  return useMemo(() => ({
    dateTime: (value: Date, style: DateFormat) =>
      locale === "ps-AF" ? formatPashtoDate(value, style) : format.dateTime(value, style),
    number: (value: number, style: "amount" | "count" = "count") => format.number(value, style),
  }), [format, locale]);
}
