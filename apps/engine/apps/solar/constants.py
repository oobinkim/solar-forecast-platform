"""태양광 패널 및 요금 관련 상수 정의"""

from dataclasses import dataclass


@dataclass
class Panel:
    """패널 기본 스펙 (1장 기준)"""

    width_m: float = 1.303
    height_m: float = 2.383
    capacity_kw: float = 0.715


@dataclass
class Rate:
    """요금/단가 관련 설정"""

    lease_rate: int = 150   # 원/kWh
    kepco_rate: int = 190   # 원/kWh


@dataclass
class Efficiency:
    """효율/열화 관련 설정"""

    initial_efficiency: float = 99.0   # %
    degradation_rate: float = 0.4      # 연간 저하율(%)
    total_years: int = 20              # 사용년수(년)


# 일 평균 발전 시간 (피크 시간 기준)
AVERAGE_PEAK_HOURS: float = 3.5
