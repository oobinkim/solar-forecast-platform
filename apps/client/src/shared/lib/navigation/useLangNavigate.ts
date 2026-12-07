import {
  useNavigate,
  useLocation,
  type NavigateOptions,
  type To,
} from "react-router-dom";

import {
  type SupportedLang,
  createLangPath,
  extractLangFromPath,
} from "./pathUtils";

/**
 * 언어를 고려한 네비게이션 훅
 * @returns 언어가 적용된 navigate 함수와 현재 언어
 */
export function useLangNavigate() {
  const navigate = useNavigate();
  const location = useLocation();

  const currentLang = extractLangFromPath(location.pathname);

  /**
   * 현재 언어를 유지하면서 경로를 이동합니다
   */
  const langNavigate: typeof navigate = (to, options?: NavigateOptions) => {
    if (typeof to === "number") {
      navigate(to);
      return;
    }

    const langPath = createLangPath(to, currentLang);
    navigate(langPath, options);
  };

  /**
   * 특정 언어로 경로를 이동합니다
   * @param to - 이동할 경로
   * @param lang - 언어 코드
   * @param options - navigate 옵션
   */
  const navigateWithLang = (
    to: To,
    lang: SupportedLang,
    options?: NavigateOptions
  ) => {
    const langPath = createLangPath(to, lang);
    navigate(langPath, options);
  };

  return {
    navigate: langNavigate,
    navigateWithLang,
    currentLang,
  };
}
