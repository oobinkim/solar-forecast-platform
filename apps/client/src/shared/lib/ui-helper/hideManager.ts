import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

interface HideManager {
  isVisible(): boolean;
  isHidden(): boolean;

  /** KST 기준 n일 뒤 자정까지 숨김 */
  hideForDays(days: number): void;

  /** 지금 시점 기준 n시간 동안 숨김 */
  hideForHours(hours: number): void;
}

/**
 * n일 / n시간 동안 보지 않기 기능을 관리하는 HideManager를 생성합니다.
 * @param featureName - 숨길 기능의 고유 이름 (쿠키 이름으로 사용)
 * @returns HideManager 인스턴스
 */
export const createHideManager = (featureName: string): HideManager => {
  const COOKIE_NAME = `HIDE_${featureName.toUpperCase()}`;

  /**
   * 쿠키 값을 가져옵니다.
   */
  const getCookie = (name: string): string | null => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);

    if (parts.length === 2) {
      return decodeURIComponent(parts.pop()?.split(";").shift() || "");
    }
    return null;
  };

  /**
   * 쿠키를 설정합니다.
   */
  const setCookie = (name: string, value: string, expiresAt: Date): void => {
    document.cookie = [
      `${name}=${encodeURIComponent(value)}`,
      `expires=${expiresAt.toUTCString()}`,
      "path=/",
      "SameSite=Lax",
    ].join("; ");
  };

  /**
   * 현재 요소가 보여야 하는지 여부
   */
  const isVisible = (): boolean => {
    const hiddenUntil = getCookie(COOKIE_NAME);
    if (!hiddenUntil) return true;

    const now = dayjs().tz("Asia/Seoul");
    const hiddenUntilDate = dayjs(hiddenUntil).tz("Asia/Seoul");

    return now.isAfter(hiddenUntilDate);
  };

  /**
   * 현재 요소가 숨겨져 있는지 여부
   */
  const isHidden = (): boolean => !isVisible();

  /**
   * KST 기준 n일 뒤 자정(00:00)까지 숨김
   */
  const hideForDays = (days: number): void => {
    const now = dayjs().tz("Asia/Seoul");
    const hiddenUntil = now.add(days, "day").startOf("day");

    setCookie(COOKIE_NAME, hiddenUntil.toISOString(), hiddenUntil.toDate());
  };

  /**
   * 지금 시점 기준 n시간 동안 숨김
   */
  const hideForHours = (hours: number): void => {
    const now = dayjs().tz("Asia/Seoul");
    const hiddenUntil = now.add(hours, "hour");

    setCookie(COOKIE_NAME, hiddenUntil.toISOString(), hiddenUntil.toDate());
  };

  return {
    isVisible,
    isHidden,
    hideForDays,
    hideForHours,
  };
};
