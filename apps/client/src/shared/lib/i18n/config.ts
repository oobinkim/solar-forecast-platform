import i18next from "i18next";
import {
  I18nextProvider,
  initReactI18next,
  Trans,
  type TransProps,
  useTranslation,
} from "react-i18next";
import Backend from "i18next-http-backend";
import LanguageDetector from "i18next-browser-languagedetector";

import {
  DEFAULT_LANGUAGE,
  DEFAULT_NAMESPACE,
  INTERPOLATION_CONFIG,
  REACT_CONFIG,
  SUPPORTED_LANGUAGES,
} from "./constant";

// Create i18next instance and configure with plugins
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore - verbatimModuleSyntax issue with i18next default export
const i18n = i18next
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore - verbatimModuleSyntax issue with i18next default export
  .use(Backend)
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore - verbatimModuleSyntax issue with i18next default export
  .use(LanguageDetector)
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore - verbatimModuleSyntax issue with i18next default export
  .use(initReactI18next);

// Initialize i18n with error handling for storage access issues
async function initializeI18n() {
  try {
    await i18n.init({
      lng: DEFAULT_LANGUAGE,
      fallbackLng: DEFAULT_LANGUAGE,
      supportedLngs: SUPPORTED_LANGUAGES,
      defaultNS: DEFAULT_NAMESPACE,
      ns: [DEFAULT_NAMESPACE],
      fallbackNS: DEFAULT_NAMESPACE,

      debug: true,
      interpolation: {
        escapeValue: false,
        prefix: INTERPOLATION_CONFIG.prefix,
        suffix: INTERPOLATION_CONFIG.suffix,
      },

      backend: {
        loadPath: "/locales/{{lng}}/{{ns}}.json",
      },

      detection: {
        order: ["path", "navigator", "htmlTag"],
        caches: [],
        lookupFromPathIndex: 0,
      },

      react: REACT_CONFIG,
    });
  } catch (error) {
    console.warn(
      "i18n initialization failed, falling back to basic config:",
      error
    );

    // Fallback initialization without LanguageDetector
    await i18n
      .use(Backend)
      .use(initReactI18next)
      .init({
        lng: DEFAULT_LANGUAGE,
        fallbackLng: DEFAULT_LANGUAGE,
        supportedLngs: SUPPORTED_LANGUAGES,
        defaultNS: DEFAULT_NAMESPACE,
        ns: [DEFAULT_NAMESPACE],
        fallbackNS: DEFAULT_NAMESPACE,
        debug: false,
        interpolation: {
          escapeValue: false,
          prefix: INTERPOLATION_CONFIG.prefix,
          suffix: INTERPOLATION_CONFIG.suffix,
        },
        backend: {
          loadPath: "/locales/{{lng}}/{{ns}}.json",
        },
        react: REACT_CONFIG,
      });
  }
}

export {
  type TransProps,
  useTranslation,
  Trans,
  I18nextProvider,
  i18n,
  initializeI18n,
};
