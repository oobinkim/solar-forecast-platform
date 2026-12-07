import { useEffect } from "react";
import { Outlet, useParams } from "react-router-dom";

import { useTranslation } from "@src/shared";

interface LangLayoutProps {
  readonly lang?: string;
}

/**
 * Layout component that handles language-specific routing and internationalization setup
 */
export function LangLayout({ lang: propLang }: LangLayoutProps) {
  const params = useParams<{ lang?: string }>();
  const currentLang = propLang || params.lang || "ko";
  const { i18n } = useTranslation();

  useEffect(() => {
    if (i18n.language !== currentLang) {
      void i18n.changeLanguage(currentLang);
    }
  }, [currentLang, i18n]);

  return <Outlet />;
}
