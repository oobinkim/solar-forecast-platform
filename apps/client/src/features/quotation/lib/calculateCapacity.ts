import { PANEL_CAPACITY_WATT } from "../model";

/**
 * 총 설치 용량 계산
 *
 * @param panelCount - 패널 개수
 * @returns 총 용량 (kW 단위, 소수점 내림 처리)
 */
export function calculateTotalCapacity(panelCount: number): string {
  const totalWatts = panelCount * PANEL_CAPACITY_WATT;
  const totalKw = totalWatts / 1000;
  // 소수점 내림 처리 (Math.floor 사용)
  const flooredKw = Math.floor(totalKw);
  return `${flooredKw}kW`;
}
