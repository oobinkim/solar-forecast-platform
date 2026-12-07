"""태양광 발전량 계산 비즈니스 로직 (면적 기반 추정)"""

from dataclasses import dataclass
from typing import Final

from apps.solar.constants import AVERAGE_PEAK_HOURS, Panel

DAYS_PER_YEAR: Final[int] = 365


@dataclass(frozen=True)
class SolarEstimateResult:
    """태양광 발전량 계산 결과 DTO"""

    panel_count: int
    total_capacity_kw: float
    base_annual_generation_kwh: float
    current_efficiency: float
    adjusted_annual_generation_kwh: float
    lease_fee: float


def calculate_panel_count(total_area_m2: float) -> int:
    panel = Panel()
    panel_area = panel.width_m * panel.height_m
    return int(total_area_m2 // panel_area)


def calculate_total_capacity(panel_count: int) -> float:
    panel = Panel()
    return panel_count * panel.capacity_kw


def calculate_base_annual_generation(total_capacity_kw: float) -> float:
    return total_capacity_kw * AVERAGE_PEAK_HOURS * DAYS_PER_YEAR


def calculate_current_efficiency(
    calculation_year: int,
    panel_efficiency: float,
    degradation_rate: float,
) -> float:
    return panel_efficiency * ((1 - degradation_rate) ** calculation_year)


def calculate_adjusted_annual_generation(
    base_annual_generation_kwh: float,
    current_efficiency: float,
    generation_efficiency: float,
) -> float:
    return base_annual_generation_kwh * current_efficiency * generation_efficiency


def calculate_lease_fee(
    adjusted_annual_generation_kwh: float,
    lease_rate: float,
) -> float:
    return adjusted_annual_generation_kwh * lease_rate


def calculate_solar_estimate(
    total_area_m2: float,
    calculation_year: int,
    panel_efficiency: float = 1.0,
    degradation_rate: float = 0.004,
    generation_efficiency: float = 0.85,
    lease_rate: float = 150.0,
) -> SolarEstimateResult:
    """태양광 발전량 종합 계산"""
    panel_count = calculate_panel_count(total_area_m2)
    total_capacity_kw = calculate_total_capacity(panel_count)
    base_annual_generation_kwh = calculate_base_annual_generation(total_capacity_kw)
    current_efficiency = calculate_current_efficiency(
        calculation_year, panel_efficiency, degradation_rate
    )
    adjusted_annual_generation_kwh = calculate_adjusted_annual_generation(
        base_annual_generation_kwh, current_efficiency, generation_efficiency
    )
    lease_fee = calculate_lease_fee(adjusted_annual_generation_kwh, lease_rate)
    return SolarEstimateResult(
        panel_count=panel_count,
        total_capacity_kw=total_capacity_kw,
        base_annual_generation_kwh=base_annual_generation_kwh,
        current_efficiency=current_efficiency,
        adjusted_annual_generation_kwh=adjusted_annual_generation_kwh,
        lease_fee=lease_fee,
    )
