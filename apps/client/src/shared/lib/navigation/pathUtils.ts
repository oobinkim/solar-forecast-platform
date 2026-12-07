/**
 * 언어별 경로 생성 및 변환 유틸리티
 */

import type { To } from "react-router-dom";

const DEFAULT_LANG = "ko" as const;
const SUPPORTED_LANGS = ["ko", "en"] as const;

type SupportedLang = (typeof SUPPORTED_LANGS)[number];

/**
 * 현재 언어에 맞는 경로를 생성합니다
 * @param to - 기본 경로 (string 또는 Path 객체)
 * @param lang - 언어 코드 (기본값: ko)
 * @returns 언어가 적용된 경로
 */
export function createLangPath(to: To, lang: SupportedLang = DEFAULT_LANG): To {
  // 기본 언어(ko)인 경우 언어 코드를 붙이지 않음
  if (lang === DEFAULT_LANG) {
    return to;
  }

  // string 타입인 경우
  if (typeof to === "string") {
    const cleanPath = to.startsWith("/") ? to : `/${to}`;
    return `/${lang}${cleanPath === "/" ? "" : cleanPath}`;
  }

  // Path 객체인 경우
  if (typeof to === "object" && to.pathname) {
    const cleanPath = to.pathname.startsWith("/")
      ? to.pathname
      : `/${to.pathname}`;
    return {
      ...to,
      pathname: `/${lang}${cleanPath === "/" ? "" : cleanPath}`,
    };
  }

  return to;
}

/**
 * 현재 경로에서 언어 코드를 추출합니다
 * @param pathname - 현재 경로
 * @returns 언어 코드 (기본값: ko)
 */
export function extractLangFromPath(pathname: string): SupportedLang {
  const segments = pathname.split("/").filter(Boolean);
  const firstSegment = segments[0];

  if (firstSegment && SUPPORTED_LANGS.includes(firstSegment as SupportedLang)) {
    return firstSegment as SupportedLang;
  }

  return DEFAULT_LANG;
}

/**
 * 경로에서 언어 코드를 제거합니다
 * @param pathname - 현재 경로
 * @returns 언어 코드가 제거된 경로
 */
export function removeLangFromPath(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  const firstSegment = segments[0];

  if (firstSegment && SUPPORTED_LANGS.includes(firstSegment as SupportedLang)) {
    const remainingPath = segments.slice(1).join("/");
    return remainingPath ? `/${remainingPath}` : "/";
  }

  return pathname;
}

export { DEFAULT_LANG, SUPPORTED_LANGS, type SupportedLang };
