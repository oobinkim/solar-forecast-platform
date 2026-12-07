import pandas as pd
from typing import List
from models import EngineConfig, SiteInfo, MonthlyGeneration, SiteAnalysisResult


class _EflhCalculator:
    """EFLH 및 발전량 계산"""
    
    def __init__(self, config: EngineConfig):
        self._config = config
    
    def _add_eflh_columns(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()
        df['EFLH'] = df['GHI'] * self._config.pr
        df['kt'] = (df['GHI'] / df['GHI_cs']).clip(0, 1.2)
        df['month'] = df.index.month
        df['year'] = df.index.year
        return df
    
    def _calc_monthly_stats(self, df: pd.DataFrame) -> List[MonthlyGeneration]:
        monthly_data = []
        for month in range(1, 13):
            month_df = df[df['month'] == month]
            if len(month_df) == 0:
                continue
            
            monthly_data.append(MonthlyGeneration(
                month=month,
                avg_eflh=month_df['EFLH'].mean(),
                avg_daily_kwh=month_df['generation_kwh'].mean(),
                total_kwh=month_df['generation_kwh'].sum(),
                days_above_threshold=int((month_df['EFLH'] >= self._config.threshold).sum()),
                total_days=len(month_df)
            ))
        return monthly_data
    
    def calculate_site(self, site: SiteInfo, df: pd.DataFrame) -> SiteAnalysisResult:
        """단일 사이트 계산"""
        df = self._add_eflh_columns(df)
        df['generation_kwh'] = df['EFLH'] * site.capacity_kw
        
        avg_eflh = df['EFLH'].mean()
        daily_gen = df['generation_kwh'].mean()
        threshold_rate = (df['EFLH'] >= self._config.threshold).mean() * 100
        
        return SiteAnalysisResult(
            site_id=site.site_id,
            name=site.name,
            capacity_kw=site.capacity_kw,
            avg_eflh=round(avg_eflh, 3),
            annual_eflh=round(avg_eflh * 365, 1),
            daily_generation_kwh=round(daily_gen, 2),
            annual_generation_mwh=round(daily_gen * 365 / 1000, 2),
            threshold_achievement_rate=round(threshold_rate, 2),
            monthly_data=self._calc_monthly_stats(df)
        )
