import { type LoaderFunctionArgs, redirect } from "react-router";

import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "@src/shared";

type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

/**
 * 주어진 문자열이 지원되는 언어인지 확인하는 타입 가드 함수
 */
const isSupportedLanguage = (lang: string): lang is SupportedLanguage => {
  return SUPPORTED_LANGUAGES.includes(lang as SupportedLanguage);
};

const langLoader = ({ params }: LoaderFunctionArgs) => {
  const lang = params.lang;

  if (!lang) {
    return redirect("/");
  }

  if (!isSupportedLanguage(lang) || lang === DEFAULT_LANGUAGE) {
    return redirect("/");
  }

  return null;
};

const redirectDefaultLangLoader = ({ params }: LoaderFunctionArgs) => {
  const lang = params.lang;

  if (!lang) {
    return redirect("/");
  }

  return null;
};

export { langLoader, redirectDefaultLangLoader };
