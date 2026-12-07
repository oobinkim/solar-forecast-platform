"""요금 계산 및 장기 발전량 시뮬레이션을 담당하는 모듈.

이 모듈은 다음과 같은 역할로 분리되어 있으며, 각 함수/메서드에서
엑셀 대비 반올림 규칙을 명시적으로 적용한다.

Core responsibilities
---------------------
TariffCalculator
    - 예상 발전량 계산: `calculate_expected_generation`
    - 잉여 전력량 계산: `calculate_surplus_power`
    - 연간 요금 계산: `calculate_annual_electricity_cost`
    - 20년 장기 시뮬레이션: `calculate_20year_generation`

Rounding policy
---------------
모든 금액/발전량 계산은 엑셀의 Half-up 규칙을 따라 `Decimal` 기반
반올림을 적용한다. 계산 단계별 반올림 위치는 아래와 같다.

* 개별 시간대 발전량/사용량 비교: 반올림 없이 차이를 누적
* 장기 시뮬레이션: `Decimal.quantize(0.01, HALF_UP)` → 원 단위/정수 변환
* 최종 합계: `_round_half_up` 헬퍼를 통해 정수 처리

이 문서화를 통해 추후 반올림 위치를 변경하거나 상수를 조정해야
할 때 참조할 수 있도록 했다.
"""

from __future__ import annotations

from copy import deepcopy
from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
from typing import Dict

import pandas as pd

from . import config_loader, constants
from .dto import EfficiencyConfig


def _round_half_up(value: float) -> int:
    """
    엑셀과 동일한 Half-up 규칙으로 반올림해 정수 반환.
    
    Args:
        value: 반올림할 실수 값
        
    Returns:
        반올림된 정수 값
    """
    return int(Decimal(str(value)).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def _quantize_half_up(value: Decimal | float | str, exponent: str = "0.01") -> Decimal:
    """Decimal.quantize helper with HALF_UP rounding.

    Args:
        value: 반올림할 값 (Decimal 혹은 숫자/문자열)
        exponent: 반올림 자릿수(기본 소수 둘째자리)

    Returns:
        Decimal: Half-up 규칙으로 반올림된 Decimal 값
    """
    decimal_value = value if isinstance(value, Decimal) else Decimal(str(value))
    return decimal_value.quantize(Decimal(exponent), rounding=ROUND_HALF_UP)


@dataclass
class YearlyComputation:
    """연차별 계산 중간값을 보관하는 데이터 클래스."""

    year: int
    efficiency_pct: Decimal
    surplus_raw: Decimal
    usable_raw: Decimal
    generation_raw: Decimal
    ever_bill_charge: Decimal
    electricity_rate_per_kwh: Decimal
    kepco_raw: Decimal
    lease_raw: Decimal
    savings_raw: Decimal
    surplus_revenue_raw: Decimal
    total_benefit_raw: Decimal

    def rounded_values(self) -> Dict[str, int]:
        """정수 값으로 반올림된 주요 지표를 반환."""

        return {
            "generation": _round_half_up(self.generation_raw),
            "surplus": _round_half_up(self.surplus_raw),
            "usable": int(self.usable_raw),
            "kepco": _round_half_up(self.kepco_raw),
            "lease": _round_half_up(self.lease_raw),
            "savings": _round_half_up(self.savings_raw),
            "surplus_revenue": _round_half_up(self.surplus_revenue_raw),
            "total_benefit": _round_half_up(self.total_benefit_raw),
        }

    def to_yearly_dict(self) -> Dict[str, float]:
        """PPT/표에 사용되는 구조로 변환."""

        rounded = self.rounded_values()
        return {
            "year": self.year,
            "efficiency": float(self.efficiency_pct),
            "generation_capacity": rounded["generation"],
            "surplus_loss": rounded["surplus"],
            "usable_generation": rounded["usable"],
            "ever_bill_charge": float(_quantize_half_up(self.ever_bill_charge, "0.01")),
            "kepco_cost": rounded["kepco"],
            "electricity_rate_per_kwh": float(self.electricity_rate_per_kwh),
            "lease_cost": rounded["lease"],
            "savings": rounded["savings"],
            "residual_generation": rounded["surplus"],
            "surplus_revenue": rounded["surplus_revenue"],
            "total_benefit": rounded["total_benefit"],
        }

    def raw_values(self) -> Dict[str, float]:
        """반올림 전 Decimal 값을 float로 반환."""

        return {
            "generation": float(self.generation_raw),
            "surplus": float(self.surplus_raw),
            "usable": float(self.usable_raw),
            "kepco": float(self.kepco_raw),
            "lease": float(self.lease_raw),
            "savings": float(self.savings_raw),
            "surplus_revenue": float(self.surplus_revenue_raw),
            "total_benefit": float(self.total_benefit_raw),
            "ever_bill_charge": float(_quantize_half_up(self.ever_bill_charge, "0.01")),
        }


def _build_efficiency_schedule(start_pct: float, drop_pct: float, years: int) -> Dict[int, float]:
    """
    연차별 효율 스케줄을 {년차: 효율} 형태로 계산.
    
    Args:
        start_pct: 시작 효율 퍼센트
        drop_pct: 연간 효율 감소 퍼센트
        years: 계산할 총 년수
        
    Returns:
        년차별 효율을 담은 딕셔너리
    """
    schedule: Dict[int, float] = {}
    start = Decimal(str(start_pct))
    drop = Decimal(str(drop_pct))
    for year in range(1, years + 1):
        value = start - drop * Decimal(year - 1)
        if value < 0:
            value = Decimal("0")
        schedule[year] = float(value)
    return schedule


class TariffCalculator:
    """요금 데이터/부하 스케줄을 기반으로 각종 도메인 계산을 수행.

    Responsibilities
    ----------------
    * 전력 사용량 csv/xlsx를 바탕으로 한 연간 요금 계산
    * 설비 용량에 따른 시간대별 예상 발전량 산출
    * 필요 시 잉여 발전량 (self-consumption 잉여) 계산
    * 20년 장기 수익/비용 시뮬레이션

    Notes about rounding
    --------------------
    * 모든 계산은 `Decimal` 기반 half-up(엑셀과 동일)으로 반올림한다.
    * `_round_half_up` 헬퍼는 정수값이 필요한 모든 지점(발전량, 금액 등)에 사용한다.
    * 장기 시뮬레이션에서 금액 관련 Decimal 값은 원 단위 및 소수점 둘째 자리까지
      `quantize(Decimal("0.01"), ROUND_HALF_UP)` 처리 후 정수로 변환한다.
    """

    def __init__(self, rates: Dict[str, Dict[str, float]] | None = None, debug_callback=None):
        """
        TariffCalculator를 초기화
        
        Args:
            rates: 사용자 정의 요금 데이터. None이면 기본값 사용
            debug_callback: 중간 계산 정보를 전달받을 콜백 (optional)
        """
        self.debug_callback = debug_callback
        self.rate_data: Dict[constants.LoadType, Dict[constants.Season, float]] = {
            load_type: {season: float(value) for season, value in seasons.items()}
            for load_type, seasons in config_loader.load_default_rates().items()
        }
        if rates:
            try:
                converted = constants.convert_rate_input(rates)
            except ValueError:
                converted = {}
            for load_type, seasons in converted.items():
                self.rate_data.setdefault(load_type, {}).update(seasons)
        self.load_schedule = self._initialize_load_schedule()

    def _initialize_load_schedule(self) -> Dict[int, Dict[int, constants.LoadType]]:
        schedule: Dict[int, Dict[int, constants.LoadType]] = {}
        for month in range(1, 13):
            schedule[month] = {}
            if month in [6, 7, 8]:
                for hour in range(24):
                    if 22 <= hour or hour < 8:
                        schedule[month][hour] = constants.LoadType.BASE
                    elif (8 <= hour < 11) or (12 <= hour < 13) or (18 <= hour < 22):
                        schedule[month][hour] = constants.LoadType.MIDDLE
                    else:
                        schedule[month][hour] = constants.LoadType.PEAK
            elif month in [3, 4, 5, 9, 10]:
                for hour in range(24):
                    if 22 <= hour or hour < 8:
                        schedule[month][hour] = constants.LoadType.BASE
                    elif (8 <= hour < 11) or (12 <= hour < 13) or (18 <= hour < 22):
                        schedule[month][hour] = constants.LoadType.MIDDLE
                    else:
                        schedule[month][hour] = constants.LoadType.PEAK
            else:
                for hour in range(24):
                    if 22 <= hour or hour < 8:
                        schedule[month][hour] = constants.LoadType.BASE
                    elif (8 <= hour < 9) or (12 <= hour < 16) or (19 <= hour < 22):
                        schedule[month][hour] = constants.LoadType.MIDDLE
                    else:
                        schedule[month][hour] = constants.LoadType.PEAK
        return schedule

    @staticmethod
    def get_season(month: int) -> constants.Season:
        if month in [6, 7, 8]:
            return constants.Season.SUMMER
        if month in [3, 4, 5, 9, 10]:
            return constants.Season.SHOULDER
        return constants.Season.WINTER

    def get_hourly_rate(self, month: int, hour: int) -> float:
        load_type = self.load_schedule[month][hour % 24]
        season = self.get_season(month)
        return float(self.rate_data[load_type][season])


    @staticmethod
    def calculate_expected_generation(total_watt_kw: float) -> Dict[int, float]:
        """
        설비 용량(kW)에 발전 비중을 곱해 시간별 예상 발전량계산.
        
        Args:
            total_watt_kw: 총 설비 용량 (kW 단위)
            
        Returns:
            시간별 예상 발전량을 담은 딕셔너리 (1~24시)
        """
        expected = {}
        for hour in range(1, 25):
            ratio = constants.GENERATION_RATIO[hour]
            expected[hour] = total_watt_kw * 3.5 * ratio
        return expected

    @staticmethod
    def calculate_surplus_power(usage_df: pd.DataFrame, expected_generation: Dict[int, float]) -> float:
        """
        예상 발전량 대비 과잉 발전(잉여 전력)을 연간 합계(kWh)로 계산.
        
        사용량보다 발전량이 많은 경우의 차이를 모두 합산.
        
        Args:
            usage_df: 시간별 사용량 데이터프레임
            expected_generation: 시간별 예상 발전량 딕셔너리
            
        Returns:
            연간 총 잉여 전력량 (kWh)
        """
        total_loss = 0.0
        for _, row in usage_df.iterrows():
            for hour in range(1, 25):
                if constants.GENERATION_RATIO[hour] == 0:
                    continue
                col_name = f"hour_{hour}"
                usage = row[col_name] if col_name in row else 0.0
                generation = expected_generation[hour]
                difference = usage - generation
                if difference < 0:
                    total_loss += abs(difference)
        return total_loss

    def calculate_annual_electricity_cost(self, monthly_hourly_usage: Dict[int, Dict[int, float]]):
        """
        엑셀 산출 로직을 옮겨온 연간 전기요금 계산.
        
        월별·시간별 사용량을 입력받아 계절별, 월별, 시간별로 세분화된
        요금 정보를 계산.
        
        Args:
            monthly_hourly_usage: {월: {시간: 사용량}} 형태의 딕셔너리
            
        Returns:
            총 요금, 총 사용량, 평균 요금, 계절별/월별/시간별 세부 내역을
            담은 딕셔너리
        """
        hourly_seasonal: Dict[int, Dict[str, float]] = {
            hour: {season.value: 0.0 for season in constants.Season}
            for hour in range(6, 20)
        }
        seasonal_breakdown = {
            season.value: {"usage": 0.0, "cost": 0.0} for season in constants.Season
        }
        monthly_breakdown: Dict[int, Dict[str, float]] = {
            month: {"usage": 0.0, "cost": 0.0} for month in range(1, 13)
        }

        # 월별 데이터를 시간별·계절별로 집계함
        for month in range(1, 13):
            season = self.get_season(month)
            for hour in range(6, 20):
                usage = monthly_hourly_usage[month][hour]
                hourly_seasonal[hour][season.value] += usage
                monthly_breakdown[month]["usage"] += usage

        # 시간별·계절별 사용량 소수점 2자리 반올림
        for hour in range(6, 20):
            for season in constants.Season:
                key = season.value
                hourly_seasonal[hour][key] = round(hourly_seasonal[hour][key], 2)

        total_cost = 0.0
        total_usage = sum(sum(hourly_seasonal[h].values()) for h in range(6, 20))
        season_month_map = {
            constants.Season.SHOULDER: 3,
            constants.Season.SUMMER: 7,
            constants.Season.WINTER: 1,
        }

        # 시간별·계절별 요금 계산 후 계절별 합계 누적
        for hour in range(6, 20):
            schedule_hour = hour - 1
            for season in constants.Season:
                usage = hourly_seasonal[hour][season.value]
                if usage == 0:
                    continue
                month = season_month_map[season]
                load_type = self.load_schedule[month][schedule_hour]
                rate = self.rate_data[load_type][season]
                cost = usage * rate
                total_cost += cost
                seasonal_breakdown[season.value]["usage"] += usage
                seasonal_breakdown[season.value]["cost"] += cost

        # 월별 요금을 별도로 계산함
        for month in range(1, 13):
            season = self.get_season(month)
            month_cost = 0.0
            for hour in range(6, 20):
                usage = monthly_hourly_usage[month][hour]
                if usage == 0:
                    continue
                schedule_hour = hour - 1
                load_type = self.load_schedule[month][schedule_hour]
                rate = self.rate_data[load_type][season]
                month_cost += usage * rate
            monthly_breakdown[month]["cost"] = month_cost

        average_rate = total_cost / total_usage if total_usage > 0 else 0.0
        return {
            "total_cost": total_cost,
            "total_usage": total_usage,
            "average_rate": average_rate,
            "seasonal_breakdown": seasonal_breakdown,
            "monthly_breakdown": monthly_breakdown,
            "hourly_breakdown": hourly_seasonal,
        }

    def calculate_20year_generation(
        self,
        total_watt_kw: float,
        annual_surplus_loss: float,
        base_ever_bill_charge: float,
        power_supply_rate: float,
        efficiency: EfficiencyConfig,
    ):
        """
        20년 장기 시뮬레이션을 통해 발전/비용/수익 지표 묶음 계산.
        
        연차별 효율 감소를 반영하여 발전량, 한전 요금, 임대 비용, 절감액,
        잉여 전력 수익 등을 계산. 전기요금은 매년 2%씩 상승한다고 가정.
        
        Args:
            total_watt_kw: 총 설비 용량 (kW)
            annual_surplus_loss: 연간 잉여 전력 손실량 (kWh)
            base_ever_bill_charge: 기준 한전 요금 단가 (원/kWh)
            power_supply_rate: 전력 공급 단가 (원/kWh)
            efficiency: 효율 설정 정보
            
        Returns:
            연도별 상세 데이터와 20년 누적 합계를 담은 딕셔너리
        """
        efficiency_schedule = _build_efficiency_schedule(
            efficiency.start_pct, efficiency.drop_pct, efficiency.years
        )

        # 스크립트 기준 계산 규칙과 동일하게 연간 데이터를 산출함
        annual_total_generation_raw = (
            Decimal(str(total_watt_kw)) * Decimal("3.5") * Decimal("365")
        )
        annual_surplus_loss_raw = Decimal(str(annual_surplus_loss))
        electricity_rate_per_kwh_dec = Decimal("205") - Decimal(str(power_supply_rate))
        electricity_rate_increase = Decimal("1.025")
        power_supply_rate_dec = Decimal(str(power_supply_rate))
        current_ever_bill_charge_dec = Decimal(str(base_ever_bill_charge))

        base_efficiency_pct = Decimal(str(efficiency_schedule.get(1, 0.0)))
        base_efficiency_ratio = base_efficiency_pct / Decimal("100")
        base_generation_raw = annual_total_generation_raw * base_efficiency_ratio
        base_surplus_raw = annual_surplus_loss_raw * base_efficiency_ratio
        base_usable_raw = base_generation_raw - base_surplus_raw

        # 20년 누적 합계 변수를 초기화함
        total_generation_20years = 0
        total_surplus_loss_20years = 0
        total_usable_20years = 0
        total_kepco_cost_20years = 0
        total_lease_cost_20years = 0
        total_savings_20years = 0
        total_surplus_revenue_20years = 0
        total_benefit_20years = 0
        yearly_data = []
        first_year_generation_display = None
        first_year_usable_display = None

        current_charge = current_ever_bill_charge_dec
        for year in range(1, efficiency.years + 1):
            efficiency_pct = efficiency_schedule.get(year, 0)
            efficiency_pct_dec = Decimal(str(efficiency_pct))
            efficiency_ratio = efficiency_pct_dec / Decimal("100")

            if year == 1:
                surplus_raw = base_surplus_raw
                usable_raw = base_usable_raw
                generation_raw = base_generation_raw
            else:
                surplus_raw = annual_surplus_loss_raw * efficiency_ratio
                usable_raw = base_usable_raw * efficiency_ratio
                generation_raw = surplus_raw + usable_raw
                current_charge = current_charge * electricity_rate_increase

            kepco_raw = usable_raw * current_charge
            lease_raw = usable_raw * power_supply_rate_dec
            savings_raw = kepco_raw - lease_raw
            surplus_revenue_raw = surplus_raw * electricity_rate_per_kwh_dec
            total_benefit_raw = savings_raw + surplus_revenue_raw

            computation = YearlyComputation(
                year=year,
                efficiency_pct=efficiency_pct_dec,
                surplus_raw=surplus_raw,
                usable_raw=usable_raw,
                generation_raw=generation_raw,
                ever_bill_charge=current_charge,
                electricity_rate_per_kwh=electricity_rate_per_kwh_dec,
                kepco_raw=kepco_raw,
                lease_raw=lease_raw,
                savings_raw=savings_raw,
                surplus_revenue_raw=surplus_revenue_raw,
                total_benefit_raw=total_benefit_raw,
            )

            yearly_data.append(computation.to_yearly_dict())
            rounded = computation.rounded_values()

            if self.debug_callback:
                self.debug_callback(
                    {
                        "year": year,
                        "raw": computation.raw_values(),
                        "rounded": rounded,
                    }
                )

            total_generation_20years += rounded["generation"]
            total_surplus_loss_20years += rounded["surplus"]
            total_usable_20years += rounded["usable"]
            total_kepco_cost_20years += rounded["kepco"]
            total_lease_cost_20years += rounded["lease"]
            total_savings_20years += rounded["savings"]
            total_surplus_revenue_20years += rounded["surplus_revenue"]
            total_benefit_20years += rounded["total_benefit"]

            if first_year_generation_display is None:
                first_year_generation_display = rounded["generation"]
                first_year_usable_display = rounded["usable"]

        return {
            "yearly_data": yearly_data,
            "total_generation_20years": total_generation_20years,
            "total_usable_20years": total_usable_20years,
            "total_surplus_loss_20years": total_surplus_loss_20years,
            "total_kepco_cost_20years": total_kepco_cost_20years,
            "total_lease_cost_20years": total_lease_cost_20years,
            "total_savings_20years": total_savings_20years,
            "total_surplus_revenue_20years": total_surplus_revenue_20years,
            "total_benefit_20years": total_benefit_20years,
            "annual_generation": first_year_generation_display or 0,
            "annual_actual_generation": first_year_usable_display or 0,
        }
