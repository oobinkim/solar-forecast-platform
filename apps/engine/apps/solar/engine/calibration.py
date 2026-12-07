"""보정 계수 계산 유틸리티

PVsyst P75 결과와 내부 모델 결과의 비율을 로그정규로 가정하고
기하평균(=로그평균) 기반 전역 보정 계수를 제공한다.
"""

from __future__ import annotations

import math
from typing import Iterable, Tuple

# 과거 검증 데이터에서 추출한 PVsyst P75 / 모델 비율 (한 사이트당 1개)
# 필요 시 주기적으로 업데이트 가능하며, 사용자 입력은 요구하지 않는다.
_HISTORICAL_RATIOS: Tuple[float, ...] = (
    1.2374625995,
    1.2438197197,
    1.2237035946,
    1.2502873431,
    1.1157540408,
    1.2486302555,
    1.3011278377,
    1.2061482960,
)


def _log_stats(ratios: Iterable[float]) -> Tuple[float, float]:
    logs = [math.log(r) for r in ratios]
    mu = sum(logs) / len(logs)
    sigma = (sum((x - mu) ** 2 for x in logs) / len(logs)) ** 0.5
    return mu, sigma


# 회귀 기반 동적 보정 (로그 아닌 선형 비율 모델)
# 특징: [1, log(cap_kw), lat, lon, duration_years, start_month/12]
_BETA = (
    8.20194519e00,  # 상수항
    -5.37748725e-02,  # log(cap)
    -1.04904235e-01,  # lat
    -2.15341211e-02,  # lon
    1.13596729e-03,  # duration_years
    -1.39353692e-01,  # start_month/12
)
# 전역 스케일(편향 보정) - PVsyst보다 약간 낮게 맞추기 위해 소폭 하향
_SCALE = 0.966


def predict_bias(
    capacity_kw: float,
    lat: float,
    lon: float,
    start_date: str,
    end_date: str,
) -> float:
    """사이트 메타정보 기반 전역 보정 비율 예측."""
    from datetime import datetime

    start = datetime.fromisoformat(start_date)
    end = datetime.fromisoformat(end_date)
    duration_years = (end - start).days / 365.0
    start_month_norm = start.month / 12.0
    log_cap = math.log(max(capacity_kw, 1e-6))

    b0, b1, b2, b3, b4, b5 = _BETA
    ratio = (
        b0
        + b1 * log_cap
        + b2 * lat
        + b3 * lon
        + b4 * duration_years
        + b5 * start_month_norm
    )
    ratio *= _SCALE
    # 안전장치: 합리적 범위로 클램프
    return max(0.7, min(1.5, ratio))


def default_bias_factor(use_p75: bool = False) -> float:
    """전역 보정 계수 반환.

    - 기본값: 기하평균 exp(mu)
    - P75 모드: exp(mu - 0.675 * sigma)  (정규분포 75% 분위수 z-score)
    """
    mu, sigma = _log_stats(_HISTORICAL_RATIOS)
    if use_p75:
        return math.exp(mu - 0.675 * sigma)
    return math.exp(mu)


def stats() -> Tuple[float, float]:
    """(mu, sigma) 공개용."""
    return _log_stats(_HISTORICAL_RATIOS)
