"""EFLH 분석 엔진용 데이터 클래스 정의"""

from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, List, Optional


@dataclass
class SiteInfo:
    """사이트 기본 정보"""

    site_id: str
    name: str
    lat: float
    lon: float
    capacity_kw: float


@dataclass
class MonthlyGeneration:
    """월별 발전량 데이터"""

    month: int
    avg_eflh: float
    avg_daily_kwh: float
    total_kwh: float
    days_above_threshold: int
    total_days: int

    def to_dict(self) -> Dict[str, object]:
        return {
            "month": self.month,
            "avg_eflh": round(self.avg_eflh, 3),
            "avg_daily_kwh": round(self.avg_daily_kwh, 2),
            "total_kwh": round(self.total_kwh, 2),
            "days_above_threshold": self.days_above_threshold,
            "total_days": self.total_days,
        }


@dataclass
class SiteAnalysisResult:
    """단일 사이트 분석 결과"""

    site_id: str
    name: str
    capacity_kw: float
    avg_eflh: float
    annual_eflh: float
    daily_generation_kwh: float
    annual_generation_mwh: float
    threshold_achievement_rate: float
    monthly_data: List[MonthlyGeneration] = field(default_factory=list)

    def to_dict(self) -> Dict[str, object]:
        return {
            "site_id": self.site_id,
            "name": self.name,
            "capacity_kw": self.capacity_kw,
            "avg_eflh": self.avg_eflh,
            "annual_eflh": self.annual_eflh,
            "daily_generation_kwh": self.daily_generation_kwh,
            "annual_generation_mwh": self.annual_generation_mwh,
            "threshold_achievement_rate": self.threshold_achievement_rate,
            "monthly_data": [m.to_dict() for m in self.monthly_data],
        }


@dataclass
class AnalysisResponse:
    """분석 응답"""

    success: bool
    message: str
    analysis_period: str
    pr_scenario: str
    threshold: float
    expected_avg_eflh: Optional[float] = None
    expected_annual_eflh: Optional[float] = None
    total_capacity_kw: Optional[float] = None
    total_daily_generation_kwh: Optional[float] = None
    total_annual_generation_mwh: Optional[float] = None
    threshold_achievement_rate: Optional[float] = None
    sites: List[SiteAnalysisResult] = field(default_factory=list)

    def to_dict(self) -> Dict[str, object]:
        return {
            "success": self.success,
            "message": self.message,
            "analysis_period": self.analysis_period,
            "pr_scenario": self.pr_scenario,
            "threshold_hours": self.threshold,
            "expected_avg_eflh_hours_per_day": self.expected_avg_eflh,
            "expected_annual_eflh_hours": self.expected_annual_eflh,
            "threshold_achievement_rate_percent": self.threshold_achievement_rate,
            "total_capacity_kw": self.total_capacity_kw,
            "total_daily_generation_kwh": self.total_daily_generation_kwh,
            "total_annual_generation_mwh": self.total_annual_generation_mwh,
            "sites": [s.to_dict() for s in self.sites],
        }


@dataclass
class EngineConfig:
    """엔진 설정"""

    pr_scenario: str = "pvsyst"
    threshold: float = 3.5
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    use_p75_bias: bool = False  # True면 75% 분위수 보정 사용
    global_bias_factor: float = field(default_factory=lambda: 1.0)
    pr: float = field(init=False)

    PR_SCENARIOS: Dict[str, float] = field(
        default_factory=lambda: {
            "conservative": 0.75,
            "typical": 0.78,
            "optimistic": 0.82,
            "pvsyst": 0.7635,
        },
        repr=False,
    )

    def __post_init__(self) -> None:
        self.pr = self.PR_SCENARIOS.get(self.pr_scenario, 0.78)
        if self.end_date is None:
            self.end_date = datetime.now().strftime("%Y-%m-%d")
        if self.start_date is None:
            end_dt = datetime.strptime(self.end_date, "%Y-%m-%d")
            start_dt = end_dt.replace(year=end_dt.year - 5)
            self.start_date = start_dt.strftime("%Y-%m-%d")

    @property
    def period_str(self) -> str:
        return f"{self.start_date} ~ {self.end_date}"
