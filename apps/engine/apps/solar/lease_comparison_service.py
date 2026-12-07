"""리스 vs 한전 요금 비교 분석 서비스"""

from typing import Any, Dict, List, Optional


class LeaseComparisonService:
    def __init__(self) -> None:
        self.default_electricity_rate = 190      # 원/kWh
        self.default_generation_efficiency = 85  # %
        self.default_lease_rate = 150            # 원/kWh
        self.default_panel_efficiency = 21.2     # %
        self.default_degradation_rate = 0.5      # % per year
        self.default_rps_rate_per_panel = 137280  # 원/패널

    def calculate_lease_comparison(
        self,
        generation_capacity_kw: float,
        annual_generation_kwh: float,
        electricity_rate: Optional[int] = None,
        generation_efficiency: Optional[float] = None,
        lease_rate: Optional[int] = None,
        panel_efficiency: Optional[float] = None,
        degradation_rate: Optional[float] = None,
        calculation_year: Optional[int] = None,
        panel_count: Optional[int] = None,
    ) -> Dict[str, Any]:
        """리스 vs 한전 요금 비교 계산 (연차별 효율 저하 반영)"""
        electricity_rate = (
            electricity_rate if electricity_rate is not None else self.default_electricity_rate
        )
        generation_efficiency = (
            generation_efficiency if generation_efficiency is not None else self.default_generation_efficiency
        )
        lease_rate = lease_rate if lease_rate is not None else self.default_lease_rate
        panel_efficiency = panel_efficiency if panel_efficiency is not None else self.default_panel_efficiency
        degradation_rate = degradation_rate if degradation_rate is not None else self.default_degradation_rate
        calculation_year = calculation_year if calculation_year is not None else 1
        panel_count = panel_count if panel_count is not None else 0

        base_annual_generation_kwh = generation_capacity_kw * 3.5 * 365

        if calculation_year == 1:
            current_efficiency = panel_efficiency / 100
        else:
            degraded = (panel_efficiency / 100) * ((100 - degradation_rate) / 100) ** (calculation_year - 1)
            current_efficiency = degraded * (generation_efficiency / 100)

        actual_generation = base_annual_generation_kwh * current_efficiency

        kepco_cost = actual_generation * electricity_rate
        lease_cost = actual_generation * lease_rate

        rps_panel_cost = panel_count * self.default_rps_rate_per_panel
        rps_alpha = rps_panel_cost * 1.5
        rps_total_cost = rps_panel_cost + rps_alpha

        annual_savings_vs_lease = kepco_cost - lease_cost
        annual_savings_vs_rps = kepco_cost - rps_total_cost
        savings_rate_lease = (annual_savings_vs_lease / kepco_cost * 100) if kepco_cost > 0 else 0
        savings_rate_rps = (annual_savings_vs_rps / kepco_cost * 100) if kepco_cost > 0 else 0

        yearly_costs = self._calculate_yearly_costs(
            base_annual_generation_kwh,
            electricity_rate,
            lease_rate,
            panel_efficiency,
            generation_efficiency,
            degradation_rate,
            20,
        )
        total_kepco_20years = sum(y["kepco_cost"] for y in yearly_costs)
        total_lease_20years = sum(y["lease_cost"] for y in yearly_costs)
        total_savings_20years = total_kepco_20years - total_lease_20years

        return {
            "input_parameters": {
                "generation_capacity_kw": generation_capacity_kw,
                "base_annual_generation_kwh": base_annual_generation_kwh,
                "electricity_rate": electricity_rate,
                "generation_efficiency": generation_efficiency,
                "lease_rate": lease_rate,
                "panel_efficiency": panel_efficiency,
                "degradation_rate": degradation_rate,
                "calculation_year": calculation_year,
                "panel_count": panel_count,
            },
            "calculations": {
                "kepco_annual_cost": kepco_cost,
                "lease_annual_cost": lease_cost,
                "rps_annual_cost": rps_total_cost,
                "annual_savings_vs_lease": annual_savings_vs_lease,
                "annual_savings_vs_rps": annual_savings_vs_rps,
                "savings_rate_lease_percent": savings_rate_lease,
                "savings_rate_rps_percent": savings_rate_rps,
                "monthly_kepco_cost": kepco_cost / 12,
                "monthly_lease_cost": lease_cost / 12,
                "monthly_rps_cost": rps_total_cost / 12,
                "monthly_savings_lease": annual_savings_vs_lease / 12,
                "monthly_savings_rps": annual_savings_vs_rps / 12,
                "savings_20years": total_savings_20years,
                "total_kepco_20years": total_kepco_20years,
                "total_lease_20years": total_lease_20years,
                "current_efficiency_percent": current_efficiency * 100,
                "actual_generation_kwh": actual_generation,
            },
            "rps_breakdown": {
                "panel_cost": rps_panel_cost,
                "alpha_cost": rps_alpha,
                "total_cost": rps_total_cost,
            },
            "yearly_breakdown": yearly_costs,
            "comparison": {
                "is_lease_beneficial": annual_savings_vs_lease > 0,
                "is_rps_beneficial": annual_savings_vs_rps > 0,
                "best_option": (
                    "KEPCO"
                    if kepco_cost <= min(lease_cost, rps_total_cost)
                    else ("Lease" if lease_cost <= rps_total_cost else "RPS")
                ),
            },
        }

    def _calculate_yearly_costs(
        self,
        base_generation_kwh: float,
        electricity_rate: int,
        lease_rate: int,
        panel_efficiency: float,
        generation_efficiency: float,
        degradation_rate: float,
        years: int,
    ) -> List[Dict[str, Any]]:
        yearly_costs = []
        for year in range(1, years + 1):
            if year == 1:
                current_efficiency = panel_efficiency / 100
            else:
                degraded = (panel_efficiency / 100) * ((100 - degradation_rate) / 100) ** (year - 1)
                current_efficiency = degraded * (generation_efficiency / 100)

            actual_generation = base_generation_kwh * current_efficiency
            kepco_cost = actual_generation * electricity_rate
            lease_cost = actual_generation * lease_rate

            yearly_costs.append({
                "year": year,
                "efficiency_percent": current_efficiency * 100,
                "generation_kwh": actual_generation,
                "kepco_cost": kepco_cost,
                "lease_cost": lease_cost,
                "savings": kepco_cost - lease_cost,
            })
        return yearly_costs

    def get_comparison_chart_data(self, comparison_result: Dict[str, Any]) -> Dict[str, Any]:
        """차트 시각화를 위한 데이터 생성"""
        calculations = comparison_result["calculations"]

        annual_savings = calculations.get("annual_savings_vs_lease", 0)
        cumulative_data = []
        cumulative_savings = 0
        for year in range(1, 21):
            cumulative_savings += annual_savings
            cumulative_data.append({"year": year, "cumulative_savings": cumulative_savings})

        return {
            "annual_comparison": {
                "categories": ["한전 요금", "리스 요금"],
                "values": [calculations["kepco_annual_cost"], calculations["lease_annual_cost"]],
                "colors": ["#ef4444", "#22c55e"],
            },
            "monthly_comparison": {
                "categories": ["한전 요금", "리스 요금"],
                "values": [calculations["monthly_kepco_cost"], calculations["monthly_lease_cost"]],
                "colors": ["#ef4444", "#22c55e"],
            },
            "cumulative_savings": cumulative_data,
        }
