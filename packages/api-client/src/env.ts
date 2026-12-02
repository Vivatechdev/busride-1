declare const process:
  | {
      env: {
        NEXT_PUBLIC_USE_MOCKS?: string;
        NEXT_PUBLIC_API_BASE_URL?: string;
        NEXT_PUBLIC_MAP_TILE_URL?: string;
        NEXT_PUBLIC_DEFAULT_LOCALE?: string;
        NEXT_PUBLIC_CURRENCY?: string;
        NEXT_PUBLIC_TIMEZONE?: string;
      };
    }
  | undefined;

export const appEnv = {
  useMocks:
    (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_USE_MOCKS : "true") !== "false",
  apiBaseUrl:
    (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_BASE_URL : "") || "",
  mapTileUrl:
    (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_MAP_TILE_URL : "") ||
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  defaultLocale:
    (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_DEFAULT_LOCALE : "") || "en",
  currency:
    (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_CURRENCY : "") || "NGN",
  timeZone:
    (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_TIMEZONE : "") || "Africa/Lagos",
} as const;
