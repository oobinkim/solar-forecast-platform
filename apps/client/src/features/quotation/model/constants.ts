import type {
  ComparisonData,
  BarsDataItem,
  LeaseYearlyData,
  KepcoYearlyData,
  ChartSeries,
} from "./types";

/**
 * 패널 1개당 용량 (Watt)
 */
export const PANEL_CAPACITY_WATT = 715;

/**
 * 리스 단가 (원/kWh)
 */
export const LEASE_RATE_PER_KWH = 149;

/**
 * 리스 단가 비교 데이터
 */
export const LEASE_COMPARISON_DATA: ComparisonData[] = [
  { id: "lease-20yr", name: "20년 리스 단가", lease: 317, KEPCO: 0 },
];

/**
 * 한전 단가 비교 데이터
 */
export const KEPCO_COMPARISON_DATA: ComparisonData[] = [
  { id: "kepco-20yr", name: "20년 한전 단가", lease: 0, KEPCO: 619 },
];

/**
 * 차트용 리스 데이터 (BarsDataItem 타입)
 */
export const LEASE_CHART_DATA: BarsDataItem[] = LEASE_COMPARISON_DATA;

/**
 * 차트용 한전 데이터 (BarsDataItem 타입)
 */
export const KEPCO_CHART_DATA: BarsDataItem[] = KEPCO_COMPARISON_DATA;

/**
 * 연간 리스 요금 데이터
 */
export const LEASE_YEARLY_DATA: LeaseYearlyData[] = [
  { id: "lease-1yr", name: "1년차", lease: 7_032 },
  { id: "lease-5yr", name: "5년차", lease: 6_930 },
  { id: "lease-10yr", name: "10년차", lease: 6_520 },
  { id: "lease-15yr", name: "15년차", lease: 5_970 },
  { id: "lease-20yr", name: "20년차", lease: 5_240 },
];

/**
 * 연간 한전 요금 데이터 (기준요금: 190원/kWh, 연 2.5% 인상)
 */
export const KEPCO_YEARLY_DATA: KepcoYearlyData[] = [
  { id: "kepco-1yr", name: "1년차", kepco: 8_920 }, // 기준
  { id: "kepco-5yr", name: "5년차", kepco: 10_093 }, // 190 * 1.025^4
  { id: "kepco-10yr", name: "10년차", kepco: 11_458 }, // 190 * 1.025^9
  { id: "kepco-15yr", name: "15년차", kepco: 13_008 }, // 190 * 1.025^14
  { id: "kepco-20yr", name: "20년차", kepco: 14_771 }, // 190 * 1.025^19
];

/**
 * 차트 시리즈 설정
 */
export const COMPARISON_SERIES: ChartSeries[] = [
  { dataKey: "lease", name: "리스", color: "#1E67EF" },
];

export const KEPCO_SERIES: ChartSeries[] = [
  { dataKey: "KEPCO", name: "한전", color: "#E1E3E8" },
];

export const LEASE_SERIES: ChartSeries[] = [
  { dataKey: "lease", name: "리스", color: "#1E67EF" },
];

export const KEPCO_YEARLY_SERIES: ChartSeries[] = [
  { dataKey: "kepco", name: "한전", color: "#E1E3E8" },
];

/**
 * 예상 절감액
 */
export const ESTIMATED_SAVINGS = "302,200,000 원";
