import type { SOLAR_ESTIMATE_REQUEST, SOLAR_ESTIMATE_RESPONSE } from "../type";

const solarEstimateRequest: SOLAR_ESTIMATE_REQUEST = {
  total_area_m2: 120, // 설치 가능 면적 (㎡)
  calculation_year: 10, // 설치 후 10년차
  panel_efficiency: 0.2, // 패널 효율 20%
  degradation_rate: 0.005, // 연간 열화율 0.5%
  generation_efficiency: 0.85, // 발전 시스템 효율 85%
  lease_rate: 150000, // kW당 연 임대료 (원)
};

const solarEstimateResponse: SOLAR_ESTIMATE_RESPONSE = {
  panel_count: 60, // 설치 패널 수
  total_capacity_kw: 18, // 총 설비 용량 (kW)
  base_annual_generation_kwh: 24000, // 기준 연간 발전량 (kWh)
  current_efficiency: 0.95, // 10년차 유효 효율 (95%)
  adjusted_annual_generation_kwh: 20400, // 효율 반영 연간 발전량
  lease_fee: 2700000, // 연간 임대료 (원)
};

export { solarEstimateRequest, solarEstimateResponse };
