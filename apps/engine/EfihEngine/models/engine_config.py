from dataclasses import dataclass, field
from typing import Optional
from datetime import datetime


@dataclass
class EngineConfig:
    """엔진 설정"""
    pr_scenario: str = 'typical'
    threshold: float = 3.5
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    pr: float = field(init=False)
    
    PR_SCENARIOS: dict = field(default_factory=lambda: {
        'conservative': 0.75,
        'typical': 0.78,
        'optimistic': 0.82
    }, repr=False)
    
    def __post_init__(self):
        self.pr = self.PR_SCENARIOS.get(self.pr_scenario, 0.78)
        
        if self.end_date is None:
            self.end_date = datetime.now().strftime('%Y-%m-%d')
        
        if self.start_date is None:
            end_dt = datetime.strptime(self.end_date, '%Y-%m-%d')
            start_dt = end_dt.replace(year=end_dt.year - 5)
            self.start_date = start_dt.strftime('%Y-%m-%d')
    
    @property
    def period_str(self) -> str:
        return f"{self.start_date} ~ {self.end_date}"
