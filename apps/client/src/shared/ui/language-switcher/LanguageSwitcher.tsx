import { useLocation } from "react-router-dom";

import {
  useTranslation,
  LANGUAGES,
  useLangNavigate,
  removeLangFromPath,
} from "../../lib";

/**
 * Language switcher component for changing the application language
 */
export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const location = useLocation();
  const { navigateWithLang } = useLangNavigate();

  const handleLanguageChange = (languageCode: string): void => {
    const pathWithoutLang = removeLangFromPath(location.pathname);
    navigateWithLang(pathWithoutLang, languageCode as "ko" | "en");
  };

  return (
    <select
      value={i18n.language}
      onChange={event => handleLanguageChange(event.target.value)}
      className="rounded border border-gray-300 px-2 py-1 text-sm"
    >
      {LANGUAGES.map(language => (
        <option key={language.code} value={language.code}>
          {language.name}
        </option>
      ))}
    </select>
  );
}
