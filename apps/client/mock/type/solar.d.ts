interface SOLAR_ESTIMATE_REQUEST {
  readonly total_area_m2: number;
  readonly calculation_year: number;
  readonly panel_efficiency: number;
  readonly degradation_rate: number;
  readonly generation_efficiency: number;
  readonly lease_rate: number;
}

interface SOLAR_ESTIMATE_RESPONSE {
  readonly panel_count: number;
  readonly total_capacity_kw: number;
  readonly base_annual_generation_kwh: number;
  readonly current_efficiency: number;
  readonly adjusted_annual_generation_kwh: number;
  readonly lease_fee: number;
}

export type { SOLAR_ESTIMATE_REQUEST, SOLAR_ESTIMATE_RESPONSE };
