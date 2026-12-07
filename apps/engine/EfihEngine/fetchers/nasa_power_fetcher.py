import requests
import pandas as pd
import numpy as np
from models import EngineConfig


class _NasaPowerFetcher:
    """NASA POWER API 데이터 수집"""
    
    _URL = 'https://power.larc.nasa.gov/api/temporal/daily/point'
    _PARAMS_TEMPLATE = {
        'parameters': 'ALLSKY_SFC_SW_DWN,CLRSKY_SFC_SW_DWN,T2M',
        'community': 'RE',
        'format': 'JSON'
    }
    
    def __init__(self, config: EngineConfig):
        self._config = config
    
    def _build_params(self, lat: float, lon: float) -> dict:
        params = self._PARAMS_TEMPLATE.copy()
        params.update({
            'longitude': lon,
            'latitude': lat,
            'start': self._config.start_date.replace('-', ''),
            'end': self._config.end_date.replace('-', '')
        })
        return params
    
    def _parse_response(self, data: dict) -> pd.DataFrame:
        df = pd.DataFrame(data['properties']['parameter'])
        df.index = pd.to_datetime(df.index, format='%Y%m%d')
        df.columns = ['GHI', 'GHI_cs', 'T2M']
        df = df.replace(-999, np.nan)
        return df
    
    def fetch(self, lat: float, lon: float) -> pd.DataFrame:
        """좌표 기반 일사량 데이터 조회"""
        try:
            response = requests.get(
                self._URL,
                params=self._build_params(lat, lon),
                timeout=60
            )
            response.raise_for_status()
            return self._parse_response(response.json())
        except Exception as e:
            raise RuntimeError(f"NASA POWER API 호출 실패: {str(e)}")
