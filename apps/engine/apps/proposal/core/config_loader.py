"""환경별로 요금 설정을 로드하는 모듈."""

from __future__ import annotations

from typing import Dict

from .constants import DEFAULT_RATE_DATA, LoadType, Season


def load_default_rates() -> Dict[LoadType, Dict[Season, float]]:
    """기본 요금 설정을 반환.

    추후 JSON/DB 등 다른 소스에서 로드하도록 커스터마이징 가능.
    """

    return DEFAULT_RATE_DATA
