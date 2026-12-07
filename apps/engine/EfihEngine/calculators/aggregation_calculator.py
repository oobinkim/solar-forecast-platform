from typing import List
from models import EngineConfig, SiteAnalysisResult, AnalysisResponse


class _AggregationCalculator:
    """집계 계산"""
    
    def __init__(self, config: EngineConfig):
        self._config = config
    
    def _create_empty_response(self, message: str) -> AnalysisResponse:
        return AnalysisResponse(
            success=False,
            message=message,
            analysis_period=self._config.period_str,
            pr_scenario=self._config.pr_scenario,
            threshold=self._config.threshold
        )
    
    def _create_error_response(self, site_name: str, error: str) -> AnalysisResponse:
        return self._create_empty_response(f"사이트 '{site_name}' 분석 실패: {error}")
    
    def aggregate(self, results: List[SiteAnalysisResult]) -> AnalysisResponse:
        """결과 집계"""
        if not results:
            return self._create_empty_response("분석할 사이트가 없습니다.")
        
        total_capacity = sum(r.capacity_kw for r in results)
        total_annual_gen = sum(r.annual_generation_mwh for r in results)
        total_daily_gen = sum(r.daily_generation_kwh for r in results)
        
        weighted_eflh = sum(r.avg_eflh * r.capacity_kw for r in results) / total_capacity
        avg_threshold_rate = sum(r.threshold_achievement_rate for r in results) / len(results)
        
        return AnalysisResponse(
            success=True,
            message=f"{len(results)}개 사이트 분석 완료",
            analysis_period=self._config.period_str,
            pr_scenario=self._config.pr_scenario,
            threshold=self._config.threshold,
            expected_avg_eflh=round(weighted_eflh, 3),
            expected_annual_eflh=round(weighted_eflh * 365, 1),
            total_capacity_kw=round(total_capacity, 2),
            total_daily_generation_kwh=round(total_daily_gen, 2),
            total_annual_generation_mwh=round(total_annual_gen, 2),
            threshold_achievement_rate=round(avg_threshold_rate, 2),
            sites=results
        )
