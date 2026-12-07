"""태양광 발전 성능 분석 엔진"""

from typing import Dict, List, Optional

from apps.solar.engine.calculators import AggregationCalculator, EflhCalculator
from apps.solar.engine.dataclasses import (
    AnalysisResponse,
    EngineConfig,
    SiteAnalysisResult,
    SiteInfo,
)
from apps.solar.engine.fetchers import NasaPowerFetcher


class SolarAnalysisEngine:
    """태양광 발전 성능 분석 엔진"""

    def __init__(
        self,
        pr_scenario: str = "typical",
        threshold: float = 3.5,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
        use_p75_bias: bool = False,
    ) -> None:
        """
        Args:
            pr_scenario: PR 시나리오 ('conservative', 'typical', 'optimistic')
            threshold: EFLH 기준값 (h/day)
            start_date: 분석 시작일 (YYYY-MM-DD), 기본값: 5년 전
            end_date: 분석 종료일 (YYYY-MM-DD), 기본값: 오늘
            use_p75_bias: 전역 보정 계수에 75% 분위수 적용 여부
        """
        self._config = EngineConfig(
            pr_scenario=pr_scenario,
            threshold=threshold,
            start_date=start_date,
            end_date=end_date,
            use_p75_bias=use_p75_bias,
        )
        self._fetcher = NasaPowerFetcher(self._config)
        self._calculator = EflhCalculator(self._config)
        self._aggregator = AggregationCalculator(self._config)

    def _process_site(self, site: SiteInfo) -> "SiteAnalysisResult":
        """단일 사이트 데이터 수집 및 계산"""
        df = self._fetcher.fetch(site.lat, site.lon)
        return self._calculator.calculate_site(site, df)

    def analyze(self, sites: List[SiteInfo]) -> AnalysisResponse:
        """
        여러 사이트 분석 수행

        Args:
            sites: 분석할 사이트 목록

        Returns:
            분석 결과
        """
        if not sites:
            return self._aggregator.aggregate([])
        results = []
        for site in sites:
            try:
                result = self._process_site(site)
                results.append(result)
            except Exception as e:
                return self._aggregator.create_error_response(site.name, str(e))
        return self._aggregator.aggregate(results)

    def analyze_single(self, site: SiteInfo) -> AnalysisResponse:
        """단일 사이트 분석"""
        return self.analyze([site])

    @staticmethod
    def to_dict(response: AnalysisResponse) -> Dict[str, object]:
        """AnalysisResponse를 dict로 변환 (JSON 직렬화용)"""
        return response.to_dict()

    @property
    def config(self) -> EngineConfig:
        """현재 엔진 설정 반환"""
        return self._config
