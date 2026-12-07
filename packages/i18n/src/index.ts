import i18n from "i18next";
import { I18nextProvider, initReactI18next, useTranslation } from "react-i18next";
import en from "./locales/en.json";
import { DEFAULT_LOCALE } from "./formatters";

export const SUPPORTED_LOCALES = [
  { code: "en", label: "English" },
  { code: "pcm", label: "Nigerian Pidgin" },
  { code: "ha", label: "Hausa" },
  { code: "yo", label: "Yorùbá" },
  { code: "ig", label: "Igbo" },
] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]["code"];

export const LOCALE_STORAGE_KEY = "busride_locale";

const localeLoaders: Record<SupportedLocale, () => Promise<Record<string, unknown>>> = {
  en: async () => en as unknown as Record<string, unknown>,
  pcm: async () => (await import("./locales/pcm.json")).default as unknown as Record<string, unknown>,
  ha: async () => (await import("./locales/ha.json")).default as unknown as Record<string, unknown>,
  yo: async () => (await import("./locales/yo.json")).default as unknown as Record<string, unknown>,
  ig: async () => (await import("./locales/ig.json")).default as unknown as Record<string, unknown>,
};

export async function loadLocaleBundle(lng: string): Promise<SupportedLocale> {
  const code = (
    SUPPORTED_LOCALES.some((item) => item.code === lng) ? lng : "en"
  ) as SupportedLocale;
  if (!i18n.hasResourceBundle(code, "translation")) {
    const bundle = await localeLoaders[code]();
    i18n.addResourceBundle(code, "translation", bundle, true, true);
  }
  return code;
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
    },
    lng: DEFAULT_LOCALE,
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

  const rawChangeLanguage = i18n.changeLanguage.bind(i18n);
  i18n.changeLanguage = (async (lng?: string, callback?: Parameters<typeof rawChangeLanguage>[1]) => {
    const target = lng ? await loadLocaleBundle(lng) : undefined;
    return rawChangeLanguage(target, callback);
  }) as typeof i18n.changeLanguage;

  if (typeof window !== "undefined") {
    i18n.on("languageChanged", (lng) => {
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, lng);
        document.documentElement.lang = lng;
      } catch {
        // Ignore storage restrictions
      }
    });
  }
}

export { i18n, I18nextProvider, useTranslation };
export * from "./formatters";
