from dataclasses import dataclass


@dataclass
class MonthlyGeneration:
    """월별 발전량 데이터"""
    month: int
    avg_eflh: float
    avg_daily_kwh: float
    total_kwh: float
    days_above_threshold: int
    total_days: int
    
    def to_dict(self) -> dict:
        return {
            'month': self.month,
            'avg_eflh': round(self.avg_eflh, 3),
            'avg_daily_kwh': round(self.avg_daily_kwh, 2),
            'total_kwh': round(self.total_kwh, 2),
            'days_above_threshold': self.days_above_threshold,
            'total_days': self.total_days
        }
