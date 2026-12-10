/**
 * Dates as each language reads them: Vietnamese "08/12/2026", English "8 Dec 2026"
 * (a spelled month, so day and month are never confused). Invalid input returns "".
 */
export function formatDate(value: string | number | Date | null | undefined, locale: "vi" | "en", withTime = false) {
  const date = value instanceof Date ? value : value == null ? null : new Date(value);
  if (!date || Number.isNaN(date.getTime())) return "";
  const time: Intl.DateTimeFormatOptions = withTime ? { hour: "2-digit", minute: "2-digit" } : {};
  return locale === "vi"
    ? new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", ...time }).format(date)
    : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", ...time }).format(date);
}

export function formatTime(value: string | number | Date, locale: "vi" | "en") {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { hour: "2-digit", minute: "2-digit" }).format(date);
}

const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** The date inked on a passport stamp: "08·12·2026" in Vietnamese, "08 DEC 2026" in English. */
export function stampDate(value: string | null | undefined, locale: "vi" | "en") {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return undefined;
  const day = String(date.getDate()).padStart(2, "0");
  return locale === "vi"
    ? `${day}·${String(date.getMonth() + 1).padStart(2, "0")}·${date.getFullYear()}`
    : `${day} ${months[date.getMonth()]} ${date.getFullYear()}`;
}
