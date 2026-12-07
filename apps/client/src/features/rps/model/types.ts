/** RPS 견적 산출 요청 입력값 */
export interface RpsEstimateInput {
  projectId?: string;
  totalKw: number;
  panelCount: number;

  /** 패널 제조사 */
  panelManufacturer?: "TRINA" | "HANWHA";
  /** 패널 용량 */
  panelCapacity?: 720 | 640;
  /** 패널 등급 */
  panelGrade?: "NONE" | "GRADE2";

  /** 미안 기준값 (기본: totalKw) */
  miAn?: number;
  /** 케이블 길이 (m), 기본 0 */
  cableLengthM: number;
  /** 구간 인상 kW당 단가 (20000~30000), 기본 0 */
  segmentMarkupPerKw: number;
  /** 전기 공사 kW당 단가 (기본 150000) */
  electricWorkPerKw: number;
  /** 대관업무 비용 (기본 300000) */
  permitCost: number;
  /** 드론 모드: AUTO, BASIC, MW */
  droneMode: "AUTO" | "BASIC" | "MW";
  /** 프로젝트 총 금액 (보험 기준, 없으면 계산된 총합 사용) */
  projectAmount?: number;
}

/** RPS 견적 항목별 산출 내역 */
export interface RpsBreakdownItem {
  code: string;
  name: string;
  unitPrice: number;
  quantity: number;
  amount: number;
  notes: string;
}

/** RPS 견적 산출 결과 */
export interface RpsEstimateResult {
  projectId?: string;
  calculatedAt: string;
  totalKw: number;
  panelCount: number;
  inputs: RpsInputSnapshot;
  breakdown: RpsBreakdownItem[];
  materialCost: number;
  laborCost: number;
  feeCost: number;
  totalCost: number;
  siteMgmtDays: number;
  debugValues: Record<string, unknown>;
}

/** 입력값 스냅샷 */
export interface RpsInputSnapshot {
  miAn: number;
  cableLengthM: number;
  segmentMarkupPerKw: number;
  projectAmount: number;
  electricWorkPerKw: number;
  permitCost: number;
  droneMode: string;
}

/** RPS 연동 요청 */
export interface RpsSyncInput {
  projectId: string;
  estimateVersion: string;
  estimateInput: RpsEstimateInput;
}

/** RPS 연동 결과 */
export interface RpsSyncResult {
  syncStatus: "SUCCESS" | "FAILED" | "PENDING";
  idempotencyKey: string;
  syncedAt: string;
  estimateResult?: RpsEstimateResult;
  errorMessage?: string;
}

/** 패널 종류별 정보 */
export interface PanelInfo {
  manufacturer: "TRINA" | "HANWHA";
  capacity: 720 | 640;
  grade: "NONE" | "GRADE2";
  unitPricePerKw: number; // 830000, 880000, 950000
  displayName: string;
}

/** 패널 종류별 상수 */
export const PANEL_TYPES: PanelInfo[] = [
  {
    manufacturer: "TRINA",
    capacity: 720,
    grade: "NONE",
    unitPricePerKw: 830000,
    displayName: "트리나 720W 무등급",
  },
  {
    manufacturer: "HANWHA",
    capacity: 640,
    grade: "NONE",
    unitPricePerKw: 880000,
    displayName: "한화 640W 무등급",
  },
  {
    manufacturer: "HANWHA",
    capacity: 640,
    grade: "GRADE2",
    unitPricePerKw: 950000,
    displayName: "한화 640W 2등급",
  },
];

/** RPS 견적 폼 기본값 */
export const DEFAULT_RPS_INPUT: RpsEstimateInput = {
  totalKw: 100,
  panelCount: 182,
  panelManufacturer: "TRINA",
  panelCapacity: 720,
  panelGrade: "NONE",
  cableLengthM: 0,
  segmentMarkupPerKw: 0,
  electricWorkPerKw: 150000,
  permitCost: 300000,
  droneMode: "AUTO",
};
