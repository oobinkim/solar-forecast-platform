const SUPPORTED_LANGUAGES = ["ko", "en"] as const;
const DEFAULT_LANGUAGE = "ko";
const DEFAULT_NAMESPACE = "common";

const LANGUAGES = [
  { code: "ko", name: "한국어" },
  { code: "en", name: "English" },
] as const;

// i18n 설정 옵션
const INTERPOLATION_CONFIG = {
  prefix: "%{",
  suffix: "}",
} as const;

const REACT_CONFIG = {
  useSuspense: true,

  // Trans 컴포넌트에서 HTML 태그 자동 변환 설정
  transSupportBasicHtmlNodes: true,
  transKeepBasicHtmlNodesFor: [
    "br",
    "strong",
    "em",
    "b",
    "i",
    "span",
    "small",
    "code",
  ] as const,
} as const;

export {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  DEFAULT_NAMESPACE,
  LANGUAGES,
  INTERPOLATION_CONFIG,
  REACT_CONFIG,
};
