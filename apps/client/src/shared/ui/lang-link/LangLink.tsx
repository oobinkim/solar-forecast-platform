import { forwardRef } from "react";
import { Link, type LinkProps, useLocation } from "react-router-dom";

import {
  createLangPath,
  extractLangFromPath,
  type SupportedLang,
} from "../../lib/navigation/pathUtils";

interface LangLinkProps extends Omit<LinkProps, "to"> {
  readonly to: string;
  readonly lang?: SupportedLang;
}

/**
 * 언어를 고려한 Link 컴포넌트
 * 현재 언어를 유지하거나 특정 언어로 링크를 생성합니다
 */
export const LangLink = forwardRef<HTMLAnchorElement, LangLinkProps>(
  ({ to, lang, ...props }, ref) => {
    const location = useLocation();
    const currentLang = extractLangFromPath(location.pathname);

    // lang prop이 있으면 해당 언어 사용, 없으면 현재 언어 유지
    const targetLang = lang ?? currentLang;
    const langPath = createLangPath(to, targetLang);

    return <Link ref={ref} to={langPath} {...props} />;
  }
);
