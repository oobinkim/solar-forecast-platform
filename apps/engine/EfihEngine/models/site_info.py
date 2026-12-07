from dataclasses import dataclass


@dataclass
class SiteInfo:
    """사이트 기본 정보"""
    site_id: str
    name: str
    lat: float
    lon: float
    capacity_kw: float
