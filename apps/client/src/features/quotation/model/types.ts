/**
 * 차트 데이터 아이템 타입
 */
export interface ChartDataItem {
  name: string;
  lease: number;
  KEPCO: number;
  [key: string]: string | number;
}

/**
 * 리스 가격 계산 API 응답 타입
 */
export interface LeasePriceResponse {
  calculations: {
    total_kepco_20years: number;
    total_lease_20years: number;
    savings_20years: number;
    savings_rate_lease_percent: number;
  };
  total_savings: string;
  lease_rate: string;
  kepco_rate: string;
  yearly_breakdown: Array<{
    year: number;
    kepco_cost: number;
    lease_cost: number;
  }>;
  chart_data: {
    lease: ChartDataItem[];
    kepco: ChartDataItem[];
  };
}

/**
 * 리스/한전 비교 차트 데이터 타입
 */
export interface ComparisonData {
  id: string;
  name: string;
  lease: number;
  KEPCO: number;
  [key: string]: string | number;
}

/**
 * 차트를 위한 데이터 타입 (인덱스 시그니처 포함)
 */
export interface BarsDataItem {
  id: string;
  name: string;
  lease: number;
  KEPCO: number;
  [key: string]: string | number;
}

/**
 * 연간 데이터 타입
 */
export interface YearlyData {
  name: string;
  lease: number;
  kepco: number;
}

/**
 * 리스 연간 데이터 타입
 */
export interface LeaseYearlyData {
  name: string;
  lease: number;
  [key: string]: string | number;
}

/**
 * 한전 연간 데이터 타입
 */
export interface KepcoYearlyData {
  name: string;
  kepco: number;
  [key: string]: string | number;
}

/**
 * 차트 시리즈 타입
 */
export interface ChartSeries {
  dataKey: string;
  name: string;
  color: string;
}

/**
 * 견적 정보 타입
 */
export interface QuotationInfo {
  address: string;
  contractPeriod: string;
  leasePrice: string;
  installationCapacity: string;
}

/**
 * localStorage에 저장되는 견적 데이터 타입
 */
export interface QuotationData {
  location: {
    id: string;
    name: string;
    address: string;
    zipCode: string;
    lat: number;
    lng: number;
    detailedAddress: string;
  } | null;
  polygon: Array<Array<{ lat: number; lng: number }>>;
  panelLayout: {
    // 각 패널: [cLat, cLng, c0lat, c0lng, c1lat, c1lng, c2lat, c2lng, c3lat, c3lng, rowId, colId, angle, polygonIndex?]
    panels: number[][];
    totalPanels: number;
    rows: number;
    columns: number;
    orientation: number;
    rowDetails: Array<{ rowId: number; panelCount: number }>;
  } | null;
  totalPanels: number;
  mapType: "normal" | "satellite";
}
