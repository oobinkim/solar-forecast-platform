import dayjs from "dayjs";

/**
 * 다음 자정까지 남은 밀리초를 반환
 *
 * 브라우저 로컬 타임존 기준으로 계산
 * React Query의 staleTime에 사용하여 당일 캐싱 구현
 */
export function getMsUntilNextMidnight(): number {
  const now = dayjs();
  const nextMidnight = now.add(1, "day").startOf("day");
  return nextMidnight.diff(now, "millisecond");
}
