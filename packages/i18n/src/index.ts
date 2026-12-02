import i18n from "i18next";
import { I18nextProvider, initReactI18next, useTranslation } from "react-i18next";
import en from "./locales/en.json";
import pcm from "./locales/pcm.json";
import ha from "./locales/ha.json";
import yo from "./locales/yo.json";
import ig from "./locales/ig.json";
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

const resources = {
  en: { translation: en },
  pcm: { translation: pcm },
  ha: { translation: ha },
  yo: { translation: yo },
  ig: { translation: ig },
};

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: DEFAULT_LOCALE,
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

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
