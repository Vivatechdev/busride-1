import i18n from "i18next";
import { initReactI18next } from "react-i18next";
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
  });
}

export { i18n };
export * from "./formatters";
export { useTranslation } from "react-i18next";
