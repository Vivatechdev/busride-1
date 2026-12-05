declare const process:
  | {
      env: {
        NEXT_PUBLIC_CURRENCY?: string;
        NEXT_PUBLIC_TIMEZONE?: string;
        NEXT_PUBLIC_DEFAULT_LOCALE?: string;
      };
    }
  | undefined;

export const DEFAULT_CURRENCY =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_CURRENCY) || "NGN";

export const DEFAULT_TIMEZONE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_TIMEZONE) || "Africa/Lagos";

export const DEFAULT_LOCALE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_DEFAULT_LOCALE) || "en";

const LOCALE_MAP: Record<string, string> = {
  en: "en-NG",
  pcm: "en-NG",
  ha: "ha-NG",
  yo: "yo-NG",
  ig: "ig-NG",
};

export function resolveIntlLocale(locale = DEFAULT_LOCALE): string {
  return LOCALE_MAP[locale] ?? "en-NG";
}

export function formatCurrency(
  amount: number,
  currency = DEFAULT_CURRENCY,
  locale = DEFAULT_LOCALE,
): string {
  return new Intl.NumberFormat(resolveIntlLocale(locale), {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(value: number, locale = DEFAULT_LOCALE): string {
  return new Intl.NumberFormat(resolveIntlLocale(locale)).format(value);
}

export function formatDateTime(
  isoUtc: string,
  options?: {
    timeZone?: string;
    locale?: string;
    dateStyle?: "short" | "medium" | "long";
    timeStyle?: "short" | "medium";
  },
): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(resolveIntlLocale(options?.locale), {
    timeZone: options?.timeZone ?? DEFAULT_TIMEZONE,
    dateStyle: options?.dateStyle ?? "medium",
    timeStyle: options?.timeStyle ?? "short",
  }).format(date);
}

export function formatTimeOnly(
  isoUtc: string,
  timeZone = DEFAULT_TIMEZONE,
  locale = DEFAULT_LOCALE,
): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatMinutesAgo(isoUtc: string, nowMs = Date.now()): {
  minutes: number;
  isStale: boolean;
  label: string;
} {
  const ts = new Date(isoUtc).getTime();
  if (Number.isNaN(ts)) {
    return { minutes: 999, isStale: true, label: "No ping yet" };
  }
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  const minutes = Math.floor(diffSec / 60);
  const isStale = diffSec >= 120; // Stale after 2 minutes without a ping
  if (diffSec < 15) return { minutes: 0, isStale: false, label: "Just now" };
  if (diffSec < 60) return { minutes: 0, isStale: false, label: `${diffSec}s ago` };
  return { minutes, isStale, label: `${minutes} min ago` };
}

export function formatRelativePing(
  isoUtc: string,
  t: (key: string, opts?: Record<string, unknown>) => string,
  nowMs = Date.now(),
): { minutes: number; isStale: boolean; label: string } {
  const ts = new Date(isoUtc).getTime();
  if (Number.isNaN(ts)) {
    return { minutes: 999, isStale: true, label: t("common.noPingYet") };
  }
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  const minutes = Math.floor(diffSec / 60);
  const isStale = diffSec >= 120;
  if (diffSec < 15) return { minutes: 0, isStale: false, label: t("common.justNow") };
  if (diffSec < 60) {
    return { minutes: 0, isStale: false, label: t("common.secondsAgo", { count: diffSec }) };
  }
  return { minutes, isStale, label: t("common.minutesAgo", { count: minutes }) };
}
