"""태양광 분석 비즈니스 로직 서비스"""

from typing import Any, Dict, List, Optional

from apps.solar.engine import SolarAnalysisEngine
from apps.solar.engine.dataclasses import SiteInfo


class SolarAnalysisService:
    """태양광 EFLH 분석 서비스"""

    @staticmethod
    def analyze(
        sites_data: List[Dict[str, Any]],
        pr_scenario: str = "pvsyst",
        threshold: float = 3.5,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        EFLH 분석 수행

        Args:
            sites_data: 사이트 정보 목록
            pr_scenario: PR 시나리오
            threshold: EFLH 기준값
            start_date: 분석 시작일
            end_date: 분석 종료일

        Returns:
            분석 결과 딕셔너리
        """
        sites = [
            SiteInfo(
                site_id=s["site_id"],
                name=s["name"],
                lat=s["lat"],
                lon=s["lon"],
                capacity_kw=s["capacity_kw"],
            )
            for s in sites_data
        ]
        engine = SolarAnalysisEngine(
            pr_scenario=pr_scenario,
            threshold=threshold,
            start_date=start_date,
            end_date=end_date,
        )
        response = engine.analyze(sites)
        return engine.to_dict(response)

    @staticmethod
    def get_pr_scenarios() -> Dict[str, Dict[str, Any]]:
        """사용 가능한 PR 시나리오 목록 반환"""
        return {
            "conservative": {
                "name": "보수적",
                "pr_value": 0.75,
                "description": "손실이 높은 환경 가정",
            },
            "typical": {
                "name": "일반적",
                "pr_value": 0.78,
                "description": "일반적인 운영 환경 가정",
            },
            "optimistic": {
                "name": "낙관적",
                "pr_value": 0.82,
                "description": "최적화된 운영 환경 가정",
            },
        }
