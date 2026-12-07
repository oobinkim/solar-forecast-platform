import { Link, useParams } from "react-router-dom";

import { useTranslation, LanguageSwitcher } from "@src/shared";

/**
 * Navigation widget component that provides main navigation and language switcher
 */
export function Navigation() {
  const params = useParams<{ lang?: string }>();
  const currentLang = params.lang || "ko";
  const { t } = useTranslation();

  const getLocalizedPath = (path: string): string => {
    if (currentLang === "ko") {
      return path === "/" ? "/" : path;
    }
    return path === "/" ? `/${currentLang}` : `/${currentLang}${path}`;
  };

  return (
    <header className="border-b bg-white shadow-sm">
      <div className="container mx-auto flex items-center justify-between p-4">
        <nav className="flex space-x-4">
          <Link
            to={getLocalizedPath("/")}
            className="text-blue-600 hover:text-blue-800"
          >
            {t("pages.home")}
          </Link>
        </nav>

        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">
            Current: {currentLang.toUpperCase()}
          </span>
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
