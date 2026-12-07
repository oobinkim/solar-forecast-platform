"""가배치(예비 배치) 면적 기반 태양광 설치 용량 추정 엔진.

위성사진에서 사용자가 지정한 폴리곤(건물 윤곽) 또는 직접 입력한 면적을 기반으로
모듈 이격거리·세트백·배치율을 고려하여 보수적인 설치 용량(kW)을 추정한다.

보수적 파라미터 적용으로 단순 면적 산정 대비 40% 이상 낮은 결과를 제공하여
과대 추정을 방지한다.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import List, Optional, Tuple

# ──────────────────────────────────────────────
# 기본 모듈 스펙 (단결정 750W 표준 패널)
# ──────────────────────────────────────────────
DEFAULT_MODULE_WIDTH_M: float = 1.134   # m (폭)
DEFAULT_MODULE_HEIGHT_M: float = 2.282  # m (길이, 경사 방향)
DEFAULT_MODULE_POWER_W: float = 750.0   # W

# ──────────────────────────────────────────────
# 보수적 배치 파라미터
# (단순 면적 대비 45% 이상 감소를 달성하도록 설정)
# ──────────────────────────────────────────────
DEFAULT_SETBACK_M: float = 1.0     # 건물 경계에서의 세트백 거리 (m)
DEFAULT_ROW_SPACING_FACTOR: float = 1.4  # 행 피치 = 모듈 길이 × 1.4 (이격거리 포함)
DEFAULT_COVERAGE_RATIO: float = 0.90     # 유효 면적 비율 (유지·보수 동선, 비정형 손실 등)

# ──────────────────────────────────────────────
# 방위(Orientation) 정의
# ──────────────────────────────────────────────
ORIENTATION_AZIMUTH_MAP: dict[str, float] = {
    "south":     180.0,  # 남향
    "southeast": 135.0,  # 남동향
    "southwest": 225.0,  # 남서향
    "east":       90.0,  # 동향
    "west":      270.0,  # 서향
    "north":       0.0,  # 북향 (비권장)
}

ORIENTATION_LABEL_MAP: dict[str, str] = {
    "south":     "남향",
    "southeast": "남동향",
    "southwest": "남서향",
    "east":      "동향",
    "west":      "서향",
    "north":     "북향",
}

ORIENTATION_CHOICES: List[Tuple[str, str]] = [
    ("south",     "남향 (기본값, 최적 방위)"),
    ("southeast", "남동향"),
    ("southwest", "남서향"),
    ("east",      "동향"),
    ("west",      "서향"),
    ("north",     "북향 (비권장)"),
]


@dataclass
class LayoutEstimate:
    """가배치 추정 결과."""

    area_m2: float          # 입력 면적 (m²)
    usable_area_m2: float   # 세트백 적용 후 유효 면적 (m²)
    panel_count: int        # 배치 가능 패널 수
    capacity_kw: float      # 추정 설치 용량 (kW)
    orientation: str        # 방위 한국어 이름 (예: 남향)
    azimuth_deg: float      # 방위각 (0=북, 90=동, 180=남, 270=서)
    module_power_w: float   # 사용한 모듈 단위 용량 (W)
    row_spacing_m: float    # 실제 적용된 행 간격(피치) (m)
    setback_m: float        # 세트백 거리 (m)

    def to_dict(self) -> dict:
        return {
            "area_m2": self.area_m2,
            "usable_area_m2": self.usable_area_m2,
            "panel_count": self.panel_count,
            "capacity_kw": self.capacity_kw,
            "orientation": self.orientation,
            "azimuth_deg": self.azimuth_deg,
            "module_power_w": self.module_power_w,
            "row_spacing_m": self.row_spacing_m,
            "setback_m": self.setback_m,
        }


class LayoutEstimator:
    """가배치 면적·폴리곤 기반 태양광 설치 용량 추정기.

    보수적 파라미터(이격거리, 세트백, 배치율)를 적용하여
    위성사진 기반 단순 면적 산정 대비 40% 이상 낮은 결과를 제공한다.

    단순 면적 대비 감소 요인:
    - 행 이격거리(row_spacing_factor=1.4): 약 28% 감소
    - 배치율(coverage_ratio=0.90): 약 10% 감소
    - 세트백(1m): 면적에 따라 10~25% 감소
    - 합산: 단순 면적 대비 약 40~55% 감소
    """

    def __init__(
        self,
        module_width_m: float = DEFAULT_MODULE_WIDTH_M,
        module_height_m: float = DEFAULT_MODULE_HEIGHT_M,
        module_power_w: float = DEFAULT_MODULE_POWER_W,
        setback_m: float = DEFAULT_SETBACK_M,
        row_spacing_factor: float = DEFAULT_ROW_SPACING_FACTOR,
        coverage_ratio: float = DEFAULT_COVERAGE_RATIO,
    ) -> None:
        """
        Args:
            module_width_m: 모듈 폭 (m, 기본값 1.134)
            module_height_m: 모듈 길이(경사 방향) (m, 기본값 2.282)
            module_power_w: 모듈 단위 용량 (W, 기본값 440)
            setback_m: 건물 경계 세트백 거리 (m, 기본값 1.0)
            row_spacing_factor: 행 피치 = module_height_m × factor (기본값 1.4)
            coverage_ratio: 유효 면적 비율 (기본값 0.90)
        """
        self.module_width_m = module_width_m
        self.module_height_m = module_height_m
        self.module_power_w = module_power_w
        self.setback_m = setback_m
        self.row_spacing_factor = row_spacing_factor
        self.coverage_ratio = coverage_ratio

    # ──────────────────────────────────────────
    # 폴리곤 지오메트리 헬퍼
    # ──────────────────────────────────────────

    @staticmethod
    def polygon_area_m2(polygon: List[Tuple[float, float]]) -> float:
        """위경도 좌표 목록으로 폴리곤 면적 계산.

        Shoelace formula를 로컬 직교 좌표계에서 적용한다.
        소규모 구역(< 10 km²)에서 충분한 정확도를 제공한다.

        Args:
            polygon: [(lat, lon), ...] 형식의 위경도 좌표 목록

        Returns:
            면적 (m²)
        """
        if len(polygon) < 3:
            return 0.0

        EARTH_R_M = 6_371_000.0  # 지구 반지름 (m)

        # 무게중심 계산
        lat0 = sum(p[0] for p in polygon) / len(polygon)
        lon0 = sum(p[1] for p in polygon) / len(polygon)
        cos_lat0 = math.cos(math.radians(lat0))
        m_per_deg_lat = EARTH_R_M * math.pi / 180.0
        m_per_deg_lon = EARTH_R_M * math.pi / 180.0 * cos_lat0

        # 위경도 → 로컬 직교 좌표(m) 변환
        pts = [
            (
                (lon - lon0) * m_per_deg_lon,
                (lat - lat0) * m_per_deg_lat,
            )
            for lat, lon in polygon
        ]

        # Shoelace formula
        n = len(pts)
        area = 0.0
        for i in range(n):
            j = (i + 1) % n
            area += pts[i][0] * pts[j][1]
            area -= pts[j][0] * pts[i][1]

        return abs(area) / 2.0

    @staticmethod
    def polygon_perimeter_m(polygon: List[Tuple[float, float]]) -> float:
        """위경도 좌표 목록으로 폴리곤 둘레 계산.

        Args:
            polygon: [(lat, lon), ...] 형식의 위경도 좌표 목록

        Returns:
            둘레 (m)
        """
        if len(polygon) < 2:
            return 0.0

        EARTH_R_M = 6_371_000.0
        lat0 = sum(p[0] for p in polygon) / len(polygon)
        cos_lat0 = math.cos(math.radians(lat0))
        m_per_deg_lat = EARTH_R_M * math.pi / 180.0
        m_per_deg_lon = EARTH_R_M * math.pi / 180.0 * cos_lat0

        perimeter = 0.0
        n = len(polygon)
        for i in range(n):
            j = (i + 1) % n
            dx = (polygon[j][1] - polygon[i][1]) * m_per_deg_lon
            dy = (polygon[j][0] - polygon[i][0]) * m_per_deg_lat
            perimeter += math.hypot(dx, dy)

        return perimeter

    # ──────────────────────────────────────────
    # 방위각 헬퍼
    # ──────────────────────────────────────────

    @staticmethod
    def orientation_to_azimuth(orientation: str) -> float:
        """방위 이름(영문)을 방위각(도)으로 변환.

        Args:
            orientation: 방위 이름 (예: 'south', 'southeast')

        Returns:
            방위각 (도)

        Raises:
            ValueError: 지원하지 않는 방위 이름
        """
        key = orientation.lower().strip()
        if key not in ORIENTATION_AZIMUTH_MAP:
            valid = ", ".join(ORIENTATION_AZIMUTH_MAP.keys())
            raise ValueError(
                f"지원하지 않는 방위: '{orientation}'. 유효 값: {valid}"
            )
        return ORIENTATION_AZIMUTH_MAP[key]

    @staticmethod
    def azimuth_to_label(azimuth_deg: float) -> str:
        """방위각(도)을 한국어 방위 이름으로 변환."""
        az = azimuth_deg % 360
        if az < 22.5 or az >= 337.5:
            return "북향"
        elif az < 67.5:
            return "북동향"
        elif az < 112.5:
            return "동향"
        elif az < 157.5:
            return "남동향"
        elif az < 202.5:
            return "남향"
        elif az < 247.5:
            return "남서향"
        elif az < 292.5:
            return "서향"
        else:
            return "북서향"

    # ──────────────────────────────────────────
    # 핵심 추정 로직
    # ──────────────────────────────────────────

    def _row_spacing_m(self, azimuth_deg: float) -> float:
        """방위각에 따른 행 간격(피치) 계산.

        남향 기준으로 기본 계수를 적용하고,
        편차가 클수록 그림자 중첩 패턴이 달라져 계수가 조정된다.

        - 남향(±30°): 기본 계수 × 1.00
        - 남동/남서(±60°): 기본 계수 × 1.00 (최적에 근접)
        - 동/서(±90°): 기본 계수 × 0.90 (동서 향 시스템은 그림자 중첩 감소)
        - 북향(>135°): 기본 계수 × 1.15 (불리한 방위, 간격 증가 필요)
        """
        deviation = abs(((azimuth_deg - 180) + 180) % 360 - 180)

        if deviation <= 30:
            factor_adj = 1.00
        elif deviation <= 60:
            factor_adj = 1.00
        elif deviation <= 90:
            factor_adj = 0.90
        else:
            factor_adj = 1.15

        return self.module_height_m * self.row_spacing_factor * factor_adj

    def _apply_setback(self, area_m2: float, perimeter_m: Optional[float] = None) -> float:
        """세트백 적용 후 유효 면적 계산.

        Args:
            area_m2: 원본 면적 (m²)
            perimeter_m: 폴리곤 둘레 (m). None이면 정사각형 근사

        Returns:
            세트백 적용 후 면적 (m²)
        """
        if area_m2 <= 0:
            return 0.0

        s = self.setback_m
        if perimeter_m is None:
            # 정사각형 근사: 둘레 ≈ 4 × sqrt(면적)
            perimeter_m = 4.0 * math.sqrt(area_m2)

        # 세트백 면적 = 둘레 × setback - 꼭짓점 보정(정사각형 기준 4개)
        # (실제로는 꼭짓점 수에 따라 다르지만, 보수적 추정을 위해 단순화)
        setback_area = perimeter_m * s - 4.0 * s * s
        usable = area_m2 - max(0.0, setback_area)
        return max(0.0, usable)

    def estimate(
        self,
        area_m2: float,
        azimuth_deg: float = 180.0,
        perimeter_m: Optional[float] = None,
    ) -> LayoutEstimate:
        """면적(m²)과 방위각으로 설치 용량을 추정한다.

        Args:
            area_m2: 배치 대상 면적 (m²)
            azimuth_deg: 패널 방위각 (도, 기본값 180=남향)
            perimeter_m: 둘레 (m). None이면 정사각형 근사 적용

        Returns:
            LayoutEstimate: 추정 결과
        """
        # 1) 세트백 적용 → 유효 면적
        usable_area_m2 = self._apply_setback(area_m2, perimeter_m)

        # 2) 유지보수 동선·비정형 손실 보정
        effective_area_m2 = usable_area_m2 * self.coverage_ratio

        # 3) 방위각별 행 피치 계산
        row_pitch_m = self._row_spacing_m(azimuth_deg)

        # 4) 패널 1장당 필요 면적 (폭 × 행 피치)
        area_per_panel_m2 = self.module_width_m * row_pitch_m

        # 5) 패널 수 및 용량
        panel_count = max(0, math.floor(effective_area_m2 / area_per_panel_m2))
        capacity_kw = round(panel_count * self.module_power_w / 1000.0, 2)

        return LayoutEstimate(
            area_m2=round(area_m2, 1),
            usable_area_m2=round(usable_area_m2, 1),
            panel_count=panel_count,
            capacity_kw=capacity_kw,
            orientation=self.azimuth_to_label(azimuth_deg),
            azimuth_deg=azimuth_deg,
            module_power_w=self.module_power_w,
            row_spacing_m=round(row_pitch_m, 2),
            setback_m=self.setback_m,
        )

    def estimate_from_polygon(
        self,
        polygon: List[Tuple[float, float]],
        azimuth_deg: float = 180.0,
    ) -> LayoutEstimate:
        """위경도 폴리곤과 방위각으로 설치 용량을 추정한다.

        Args:
            polygon: [(lat, lon), ...] 형식의 위경도 좌표 목록 (3점 이상)
            azimuth_deg: 패널 방위각 (도, 기본값 180=남향)

        Returns:
            LayoutEstimate: 추정 결과
        """
        area_m2 = self.polygon_area_m2(polygon)
        perimeter_m = self.polygon_perimeter_m(polygon)
        return self.estimate(area_m2, azimuth_deg, perimeter_m)
