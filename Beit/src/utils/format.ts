import type { Language } from "../features/i18n/useLanguage";

export const APP_CURRENCY = "USD";

function getLocale(language: Language): string {
  return language === "ar" ? "ar" : "en-US";
}

export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(getLocale(language)).format(value);
}

export function formatCurrency(value: number, language: Language): string {
  return new Intl.NumberFormat(getLocale(language), {
    style: "currency",
    currency: APP_CURRENCY,
  }).format(value);
}

export function formatDateTime(
  value: string | Date,
  language: Language
): string {
  return new Intl.DateTimeFormat(getLocale(language), {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatRelativeTime(
  value: string | Date,
  language: Language,
  now = Date.now()
): string {
  const differenceSeconds = (new Date(value).getTime() - now) / 1000;
  const absoluteSeconds = Math.abs(differenceSeconds);
  let unit: Intl.RelativeTimeFormatUnit = "second";
  let amount = differenceSeconds;

  if (absoluteSeconds >= 86_400) {
    unit = "day";
    amount = differenceSeconds / 86_400;
  } else if (absoluteSeconds >= 3_600) {
    unit = "hour";
    amount = differenceSeconds / 3_600;
  } else if (absoluteSeconds >= 60) {
    unit = "minute";
    amount = differenceSeconds / 60;
  }

  return new Intl.RelativeTimeFormat(getLocale(language), {
    numeric: "auto",
  }).format(Math.round(amount), unit);
}
