"""NASA POWER API 데이터 수집 모듈"""

import numpy as np
import pandas as pd
import requests

from apps.solar.engine.dataclasses import EngineConfig


class NasaPowerFetcher:
    """NASA POWER API 데이터 수집"""

    _URL: str = "https://power.larc.nasa.gov/api/temporal/daily/point"
    _PARAMS_TEMPLATE: dict = {
        "parameters": "ALLSKY_SFC_SW_DWN,CLRSKY_SFC_SW_DWN,T2M",
        "community": "RE",
        "format": "JSON",
    }
    _TIMEOUT_SECONDS: int = 60

    def __init__(self, config: EngineConfig) -> None:
        self._config = config

    def _build_params(self, lat: float, lon: float) -> dict:
        params = self._PARAMS_TEMPLATE.copy()
        start_date = self._config.start_date or ""
        end_date = self._config.end_date or ""
        params.update(
            {
                "longitude": lon,
                "latitude": lat,
                "start": start_date.replace("-", ""),
                "end": end_date.replace("-", ""),
            }
        )
        return params

    def _parse_response(self, data: dict) -> pd.DataFrame:
        df = pd.DataFrame(data["properties"]["parameter"])
        df.index = pd.to_datetime(df.index, format="%Y%m%d")
        df.columns = ["GHI", "GHI_cs", "T2M"]
        df = df.replace(-999, np.nan)
        return df

    def fetch(self, lat: float, lon: float) -> pd.DataFrame:
        """
        좌표 기반 일사량 데이터 조회

        Args:
            lat: 위도
            lon: 경도

        Returns:
            일사량 데이터 DataFrame

        Raises:
            RuntimeError: API 호출 실패 시
        """
        try:
            response = requests.get(
                self._URL,
                params=self._build_params(lat, lon),
                timeout=self._TIMEOUT_SECONDS,
            )
            response.raise_for_status()
            return self._parse_response(response.json())
        except requests.RequestException as e:
            raise RuntimeError(f"NASA POWER API 호출 실패: {str(e)}") from e
