from dataclasses import dataclass, field
from typing import List
from .monthly_generation import MonthlyGeneration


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
    
    def to_dict(self) -> dict:
        return {
            'site_id': self.site_id,
            'name': self.name,
            'capacity_kw': self.capacity_kw,
            'avg_eflh': self.avg_eflh,
            'annual_eflh': self.annual_eflh,
            'daily_generation_kwh': self.daily_generation_kwh,
            'annual_generation_mwh': self.annual_generation_mwh,
            'threshold_achievement_rate': self.threshold_achievement_rate,
            'monthly_data': [m.to_dict() for m in self.monthly_data]
        }
