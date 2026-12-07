/** 제안서 생성 요청 파라미터 (snake_case — API 일관성 유지) */
export interface ProposalCreateParams {
  name: string;
  address: string;
  capacity_kw: number;
  power_supply_rate?: number;
  re100_rate?: number;
  carbon_offset_rate?: number;
  rates?: Record<string, Record<string, number>>;
  efficiency?: EfficiencyConfig;
}

/** RPS 제안서 생성 요청 파라미터 */
export interface RpsProposalCreateParams {
  name: string;
  address: string;
  capacity_kw: number;
  panel_count: number;
}

/** 효율 설정 */
export interface EfficiencyConfig {
  start_pct: number;
  drop_pct: number;
  years: number;
}

/** 제출 응답 */
export interface ProposalSubmitResult {
  task_id: string;
  status_url: string;
}

/** 작업 상태 응답 */
export interface ProposalTaskStatus {
  task_id: string;
  status: "PENDING" | "STARTED" | "RETRY" | "SUCCESS" | "FAILURE";
  result?: Record<string, unknown>;
  download_url?: string;
  error?: string;
}

/** 제안서 생성 라이프사이클 단계 */
export type ProposalPhase =
  | "idle"
  | "submitting"
  | "polling"
  | "completed"
  | "failed";

/** 부하/계절별 요금 기본값 */
export const DEFAULT_RATES: Record<string, Record<string, number>> = {
  경부하: { 간절기: 110.9, 하절기: 110.9, 동절기: 117.9 },
  중간부하: { 간절기: 163.8, 하절기: 133.4, 동절기: 164.0 },
  최대부하: { 간절기: 245.9, 하절기: 164.1, 동절기: 221.5 },
};

/** 기본 옵션값 */
export const DEFAULT_PROPOSAL_PARAMS = {
  power_supply_rate: 149,
  re100_rate: 71.1,
  carbon_offset_rate: 3.99,
  efficiency: { start_pct: 99.0, drop_pct: 0.4, years: 20 } as EfficiencyConfig,
} as const;
