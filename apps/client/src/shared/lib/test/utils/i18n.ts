import * as i18next from "i18next";
import { initReactI18next } from "react-i18next";

// 테스트용 리소스 모듈로 불러오기 (public은 Vite에서 import 불가하므로 src 내 복사본 사용)
import koTranslations from "../../i18n/locales/ko/common.json";
import enTranslations from "../../i18n/locales/en/common.json";

// i18n 설정 상수 가져오기
import {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  DEFAULT_NAMESPACE,
  INTERPOLATION_CONFIG,
  REACT_CONFIG,
} from "../../i18n/constant";

/**
 * 테스트용 i18n 인스턴스 생성
 */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore - i18next v25 types broken with verbatimModuleSyntax
const testI18n = i18next.createInstance().use(initReactI18next);

testI18n.init({
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: SUPPORTED_LANGUAGES,
  defaultNS: DEFAULT_NAMESPACE,

  // 테스트에서는 모듈로 불러온 리소스 사용
  resources: {
    ko: {
      common: koTranslations,
    },
    en: {
      common: enTranslations,
    },
  },

  interpolation: INTERPOLATION_CONFIG,

  react: REACT_CONFIG,
});

export { testI18n };
