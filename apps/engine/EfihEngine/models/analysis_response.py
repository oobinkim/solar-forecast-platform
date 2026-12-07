from dataclasses import dataclass, field
from typing import List, Optional
from .site_analysis_result import SiteAnalysisResult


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
    
    def to_dict(self) -> dict:
        return {
            'success': self.success,
            'message': self.message,
            'analysis_period': self.analysis_period,
            'pr_scenario': self.pr_scenario,
            'threshold_hours': self.threshold,
            'expected_avg_eflh_hours_per_day': self.expected_avg_eflh,
            'expected_annual_eflh_hours': self.expected_annual_eflh,
            'threshold_achievement_rate_percent': self.threshold_achievement_rate,
            'total_capacity_kw': self.total_capacity_kw,
            'total_daily_generation_kwh': self.total_daily_generation_kwh,
            'total_annual_generation_mwh': self.total_annual_generation_mwh,
            'sites': [s.to_dict() for s in self.sites]
        }
