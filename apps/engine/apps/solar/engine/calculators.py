"""EFLH 및 집계 계산 모듈"""

from typing import List

import pandas as pd

from apps.solar.engine.dataclasses import (
    AnalysisResponse,
    EngineConfig,
    MonthlyGeneration,
    SiteAnalysisResult,
    SiteInfo,
)
from apps.solar.engine.calibration import predict_bias


class EflhCalculator:
    """EFLH 및 발전량 계산"""

    def __init__(self, config: EngineConfig) -> None:
        self._config = config

    def _add_eflh_columns(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()
        # PR 곱셈 후, 메타정보 기반 보정 계수 추가
        start_date = self._config.start_date
        end_date = self._config.end_date
        if start_date is None or end_date is None:
            raise ValueError("분석 기간이 초기화되지 않았습니다.")
        bias = predict_bias(
            capacity_kw=getattr(self, "_current_capacity_kw", 1.0),
            lat=getattr(self, "_current_lat", 0.0),
            lon=getattr(self, "_current_lon", 0.0),
            start_date=start_date,
            end_date=end_date,
        )
        df["EFLH"] = df["GHI"] * self._config.pr * bias
        df["kt"] = (df["GHI"] / df["GHI_cs"]).clip(0, 1.2)
        df["month"] = df.index.month
        df["year"] = df.index.year
        return df

    def _calc_monthly_stats(self, df: pd.DataFrame) -> List[MonthlyGeneration]:
        monthly_data = []
        for month in range(1, 13):
            month_df = df[df["month"] == month]
            if len(month_df) == 0:
                continue
            monthly_data.append(
                MonthlyGeneration(
                    month=month,
                    avg_eflh=month_df["EFLH"].mean(),
                    avg_daily_kwh=month_df["generation_kwh"].mean(),
                    total_kwh=month_df["generation_kwh"].sum(),
                    days_above_threshold=int(
                        (month_df["EFLH"] >= self._config.threshold).sum()
                    ),
                    total_days=len(month_df),
                )
            )
        return monthly_data

    def calculate_site(
        self, site: SiteInfo, df: pd.DataFrame
    ) -> SiteAnalysisResult:
        """
        단일 사이트 EFLH 계산

        Args:
            site: 사이트 정보
            df: 일사량 데이터

        Returns:
            사이트 분석 결과
        """
        # 현재 사이트 정보 저장 → 보정 계산에 활용
        self._current_capacity_kw = site.capacity_kw
        self._current_lat = site.lat
        self._current_lon = site.lon
        df = self._add_eflh_columns(df)
        df["generation_kwh"] = df["EFLH"] * site.capacity_kw
        avg_eflh = df["EFLH"].mean()
        daily_gen = df["generation_kwh"].mean()
        threshold_rate = (df["EFLH"] >= self._config.threshold).mean() * 100
        return SiteAnalysisResult(
            site_id=site.site_id,
            name=site.name,
            capacity_kw=site.capacity_kw,
            avg_eflh=round(avg_eflh, 3),
            annual_eflh=round(avg_eflh * 365, 1),
            daily_generation_kwh=round(daily_gen, 2),
            annual_generation_mwh=round(daily_gen * 365 / 1000, 2),
            threshold_achievement_rate=round(threshold_rate, 2),
            monthly_data=self._calc_monthly_stats(df),
        )


class AggregationCalculator:
    """결과 집계 계산"""

    def __init__(self, config: EngineConfig) -> None:
        self._config = config

    def _create_empty_response(self, message: str) -> AnalysisResponse:
        return AnalysisResponse(
            success=False,
            message=message,
            analysis_period=self._config.period_str,
            pr_scenario=self._config.pr_scenario,
            threshold=self._config.threshold,
        )

    def create_error_response(self, site_name: str, error: str) -> AnalysisResponse:
        """에러 응답 생성"""
        return self._create_empty_response(f"사이트 '{site_name}' 분석 실패: {error}")

    def aggregate(self, results: List[SiteAnalysisResult]) -> AnalysisResponse:
        """
        여러 사이트 결과 집계

        Args:
            results: 사이트별 분석 결과 목록

        Returns:
            집계된 분석 응답
        """
        if not results:
            return self._create_empty_response("분석할 사이트가 없습니다.")
        total_capacity = sum(r.capacity_kw for r in results)
        total_annual_gen = sum(r.annual_generation_mwh for r in results)
        total_daily_gen = sum(r.daily_generation_kwh for r in results)
        weighted_eflh = (
            sum(r.avg_eflh * r.capacity_kw for r in results) / total_capacity
        )
        avg_threshold_rate = (
            sum(r.threshold_achievement_rate for r in results) / len(results)
        )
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
            sites=results,
        )
